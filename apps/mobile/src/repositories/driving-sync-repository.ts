import { simplifyPath } from '@pendura/shared';

import { StorageKey } from '@/constants/storage-keys';
import { db, transaction } from '@/lib/db';
import { deviceStorage } from '@/lib/device-storage';
import { supabase } from '@/lib/supabase';

/**
 * Syncs the driving side (learner, sessions, errors, practical mock exams, stage progress) with
 * Supabase. Offline-first: rows carry the id generated on the phone (`client_id` on the server),
 * so a session recorded without network uploads once and never duplicates (§4.5).
 *
 * The GPS trail is precise location data, so it is uploaded only when the learner turns on
 * "Save routes to my account" (off by default), and only as a simplified line, never the raw log.
 * Exam centres are matched by their official slug (supabase/migrations/…_exam_centers.sql).
 */
const CHUNK = 200;
const chunks = <T,>(items: T[], size = CHUNK) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
/** Learner's choice (Profile > Account). Off by default. */
export const cloudTrailsEnabled = () => deviceStorage.read<boolean>(StorageKey.CLOUD_TRAILS) === true;

async function trailOf(sessionId: string): Promise<string | null> {
  const points = await db().getAllAsync<{ latitude: number; longitude: number }>(
    'SELECT latitude, longitude FROM session_points WHERE session_id = ? ORDER BY recorded_at',
    sessionId,
  );
  const line = simplifyPath(points, 10, 500);
  if (line.length < 2) return null;
  return `SRID=4326;LINESTRING(${line.map((p) => `${p.longitude.toFixed(6)} ${p.latitude.toFixed(6)}`).join(',')})`;
}

/** Removes every uploaded trail (the learner turned the option off). Retries on the next sync if offline. */
export async function clearTrails(userId: string) {
  deviceStorage.write(StorageKey.TRAILS_CLEAR_PENDING, true);
  if (!supabase) return;
  await must(supabase.from('sessions').update({ path: null }).eq('student_id', userId).not('path', 'is', null));
  deviceStorage.remove(StorageKey.TRAILS_CLEAR_PENDING);
}

const point = (lat: number | null, lng: number | null) => (lat === null || lng === null ? null : `SRID=4326;POINT(${lng} ${lat})`);

interface LearnerRow {
  exam_center_id: string | null;
  id: string; name: string; birth_year: number | null; imt_notified_at: string | null; school_name: string | null;
  gearbox: 'manual' | 'automatic'; confidence: string; current_stage: number; safety_accepted_at: string | null;
  created_at: string; updated_at: string; synced_at: string | null;
}
interface SessionRow {
  id: string; kind: 'practice' | 'mock'; stage: number; started_at: string; ended_at: string | null; distance_m: number;
  duration_s: number; avg_speed_kmh: number; rating_calm: number | null; rating_control: number | null;
  rating_attention: number | null; notes: string | null; route_id: string | null;
}
interface ErrorRow { id: string; session_id: string; category: string; severity: string; latitude: number | null; longitude: number | null; created_at: string }
interface MockRow { id: string; session_id: string; minor_count: number; serious_count: number; result: string; created_at: string }
interface StageRow { stage: number; sessions_done: number; completed_at: string | null; unlocked_at: string | null }

async function must<T = unknown>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as T;
}

/** Server session uuid for each local session id. */
async function sessionIds(clientIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  for (const part of chunks(clientIds)) {
    const rows = await must<{ id: string; client_id: string }[]>(supabase!.from('sessions').select('id, client_id').in('client_id', part));
    for (const r of rows) map.set(r.client_id, r.id);
  }
  return map;
}

export async function syncDriving(userId: string): Promise<void> {
  if (!supabase) return;
  const database = db();
  const learner = await database.getFirstAsync<LearnerRow>('SELECT * FROM learner LIMIT 1');

  if (!learner) {
    await restore(userId);
    return;
  }

  // Onboarded on this phone before signing in to an account that already has a learner: the
  // account wins, so a fresh onboarding never overwrites real data. Sessions recorded here are
  // kept and upload below.
  if (!learner.synced_at) {
    const existing = await must<{ id: string } | null>(supabase.from('students').select('id').eq('id', userId).maybeSingle());
    if (existing) {
      await database.runAsync('DELETE FROM learner');
      await restore(userId);
      return syncDriving(userId);
    }
  }

  // ── Learner ──────────────────────────────────────────────────────────────────────────────
  await must(supabase.from('profiles').update({ name: learner.name, birth_year: learner.birth_year }).eq('id', userId));
  // Local centre ids are the official slugs; the server keys exam_centers by uuid.
  let examCenterId: string | null = null;
  if (learner.exam_center_id) {
    const center = await must<{ id: string } | null>(supabase.from('exam_centers').select('id').eq('slug', learner.exam_center_id).maybeSingle());
    examCenterId = center?.id ?? null;
  }
  // `plan` is never sent: it only changes through the payments webhook (RLS enforces it).
  await must(
    supabase.from('students').upsert(
      {
        id: userId,
        school_name: learner.school_name,
        exam_center_id: examCenterId,
        gearbox: learner.gearbox,
        confidence: learner.confidence,
        imt_notified_at: learner.imt_notified_at,
        current_stage: learner.current_stage,
        safety_accepted_at: learner.safety_accepted_at,
      },
      { onConflict: 'id' },
    ),
  );

  if (deviceStorage.read<boolean>(StorageKey.TRAILS_CLEAR_PENDING)) await clearTrails(userId);

  // ── Finished sessions not uploaded yet ───────────────────────────────────────────────────
  const sessions = await database.getAllAsync<SessionRow>('SELECT * FROM sessions WHERE synced_at IS NULL AND ended_at IS NOT NULL');
  const withTrails = cloudTrailsEnabled();
  const trails = new Map<string, string | null>();
  if (withTrails) for (const s of sessions) trails.set(s.id, await trailOf(s.id));
  // Practice routes are linked only when the server still has them (demo routes never are).
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const routeIds = [...new Set(sessions.map((s) => s.route_id).filter((id): id is string => Boolean(id && UUID.test(id))))];
  const knownRoutes = new Set<string>();
  for (const part of chunks(routeIds)) {
    const rows = await must<{ id: string }[]>(supabase.from('training_routes').select('id').in('id', part));
    rows.forEach((r) => knownRoutes.add(r.id));
  }
  for (const part of chunks(sessions)) {
    await must(
      supabase.from('sessions').upsert(
        part.map((s) => ({
          ...(withTrails ? { path: trails.get(s.id) ?? null } : {}),
          route_id: s.route_id && knownRoutes.has(s.route_id) ? s.route_id : null,
          client_id: s.id, student_id: userId, kind: s.kind, stage: s.stage, started_at: s.started_at, ended_at: s.ended_at,
          distance_m: s.distance_m, duration_s: s.duration_s, avg_speed_kmh: Math.round(s.avg_speed_kmh * 10) / 10,
          rating_calm: s.rating_calm, rating_control: s.rating_control, rating_attention: s.rating_attention, notes: s.notes,
        })),
        { onConflict: 'client_id' },
      ),
    );
  }

  // Errors and mock exams point at the server session, so resolve those ids first.
  const errors = await database.getAllAsync<ErrorRow>(
    'SELECT e.* FROM session_errors e JOIN sessions s ON s.id = e.session_id WHERE e.synced_at IS NULL AND s.ended_at IS NOT NULL',
  );
  const mocks = await database.getAllAsync<MockRow>('SELECT * FROM mock_exams WHERE synced_at IS NULL');
  const ids = await sessionIds([...new Set([...errors.map((e) => e.session_id), ...mocks.map((m) => m.session_id)])]);

  const readyErrors = errors.filter((e) => ids.has(e.session_id));
  for (const part of chunks(readyErrors)) {
    await must(
      supabase.from('session_errors').upsert(
        part.map((e) => ({
          client_id: e.id, session_id: ids.get(e.session_id), category: e.category, severity: e.severity,
          location: point(e.latitude, e.longitude), created_at: e.created_at,
        })),
        { onConflict: 'client_id', ignoreDuplicates: true },
      ),
    );
  }
  const readyMocks = mocks.filter((m) => ids.has(m.session_id));
  for (const part of chunks(readyMocks)) {
    await must(
      supabase.from('mock_exams').upsert(
        part.map((m) => ({
          client_id: m.id, student_id: userId, session_id: ids.get(m.session_id), minor_count: m.minor_count,
          serious_count: m.serious_count, result: m.result, created_at: m.created_at,
        })),
        { onConflict: 'client_id', ignoreDuplicates: true },
      ),
    );
  }

  const stages = await database.getAllAsync<StageRow>('SELECT * FROM stage_progress');
  if (stages.length) {
    await must(
      supabase.from('stage_progress').upsert(
        stages.map((s) => ({ student_id: userId, stage: s.stage, sessions_done: s.sessions_done, unlocked_at: s.unlocked_at, completed_at: s.completed_at })),
        { onConflict: 'student_id,stage' },
      ),
    );
  }

  const now = new Date().toISOString();
  await transaction(async (tx) => {
    for (const part of chunks(sessions.map((s) => s.id))) {
      await tx.runAsync(`UPDATE sessions SET synced_at = ? WHERE id IN (${part.map(() => '?').join(',')})`, now, ...part);
    }
    for (const part of chunks(readyErrors.map((e) => e.id))) {
      await tx.runAsync(`UPDATE session_errors SET synced_at = ? WHERE id IN (${part.map(() => '?').join(',')})`, now, ...part);
    }
    for (const part of chunks(readyMocks.map((m) => m.id))) {
      await tx.runAsync(`UPDATE mock_exams SET synced_at = ? WHERE id IN (${part.map(() => '?').join(',')})`, now, ...part);
    }
    await tx.runAsync('UPDATE learner SET synced_at = ?', now);
    await tx.runAsync('UPDATE stage_progress SET synced_at = ?', now);
  });
}

/** A new phone signs in to an existing account: bring the learner and their history down. */
async function restore(userId: string) {
  const student = await must<{ exam_center_id: string | null; school_name: string | null; gearbox: 'manual' | 'automatic'; confidence: string; imt_notified_at: string | null; current_stage: number; plan: string; safety_accepted_at: string | null } | null>(
    supabase!.from('students').select('*').eq('id', userId).maybeSingle(),
  );
  if (!student) return; // signed in before finishing onboarding: nothing to restore
  const centerSlug = student.exam_center_id
    ? (await must<{ slug: string } | null>(supabase!.from('exam_centers').select('slug').eq('id', student.exam_center_id).maybeSingle()))?.slug ?? null
    : null;
  const profile = await must<{ name: string; birth_year: number | null } | null>(supabase!.from('profiles').select('name, birth_year').eq('id', userId).maybeSingle());
  const sessions = await must<(SessionRow & { client_id: string; id: string })[]>(supabase!.from('sessions').select('*').eq('student_id', userId));
  const byServerId = new Map(sessions.map((s) => [s.id, s.client_id]));
  const errors: (ErrorRow & { client_id: string })[] = [];
  for (const part of chunks(sessions.map((s) => s.id))) {
    errors.push(...(await must<(ErrorRow & { client_id: string })[]>(supabase!.from('session_errors').select('id, client_id, session_id, category, severity, created_at').in('session_id', part))));
  }
  const mocks = await must<(MockRow & { client_id: string })[]>(supabase!.from('mock_exams').select('*').eq('student_id', userId));
  const stages = await must<StageRow[]>(supabase!.from('stage_progress').select('stage, sessions_done, completed_at, unlocked_at').eq('student_id', userId));
  const now = new Date().toISOString();

  await transaction(async (tx) => {
    await tx.runAsync(
      `INSERT INTO learner (id, name, birth_year, has_tutor, imt_notified_at, school_name, exam_center_id, gearbox, confidence, current_stage, plan, safety_accepted_at, created_at, updated_at, synced_at)
       VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      userId, profile?.name ?? '', profile?.birth_year ?? null, student.imt_notified_at, student.school_name, centerSlug, student.gearbox,
      student.confidence, student.current_stage, student.plan, student.safety_accepted_at, now, now, now,
    );
    for (const s of sessions) {
      await tx.runAsync(
        `INSERT OR IGNORE INTO sessions (id, kind, stage, route_id, started_at, ended_at, distance_m, duration_s, avg_speed_kmh, rating_calm, rating_control, rating_attention, notes, synced_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        s.client_id, s.kind, s.stage, s.route_id ?? null, s.started_at, s.ended_at, s.distance_m, s.duration_s, Number(s.avg_speed_kmh),
        s.rating_calm, s.rating_control, s.rating_attention, s.notes, now,
      );
    }
    for (const e of errors) {
      await tx.runAsync(
        'INSERT OR IGNORE INTO session_errors (id, session_id, category, severity, created_at, synced_at) VALUES (?, ?, ?, ?, ?, ?)',
        e.client_id, byServerId.get(e.session_id) ?? e.session_id, e.category, e.severity, e.created_at, now,
      );
    }
    for (const m of mocks) {
      await tx.runAsync(
        'INSERT OR IGNORE INTO mock_exams (id, session_id, minor_count, serious_count, result, created_at, synced_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        m.client_id, byServerId.get(m.session_id) ?? m.session_id, m.minor_count, m.serious_count, m.result, m.created_at, now,
      );
    }
    for (const st of stages) {
      await tx.runAsync(
        'INSERT OR REPLACE INTO stage_progress (stage, sessions_done, completed_at, unlocked_at, synced_at) VALUES (?, ?, ?, ?, ?)',
        st.stage, st.sessions_done, st.completed_at, st.unlocked_at, now,
      );
    }
  });
}
