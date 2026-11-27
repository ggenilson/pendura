import {
  isStageNumber,
  mockOutcome,
  pathLengthMeters,
  type ErrorCategory,
  type Severity,
  type StageNumber,
} from '@pendura/shared';

import { db, transaction } from '@/lib/db';
import { newId } from '@/lib/ids';
import type {
  MockExam,
  MockExamDetail,
  Session,
  SessionDetail,
  SessionError,
  SessionKind,
  TrackPoint,
  TutorRating,
} from '@/models/session';

interface SessionRow {
  id: string;
  kind: SessionKind;
  stage: number;
  route_id: string | null;
  started_at: string;
  ended_at: string | null;
  distance_m: number;
  duration_s: number;
  avg_speed_kmh: number;
  max_speed_kmh: number;
  rating_calm: number | null;
  rating_control: number | null;
  rating_attention: number | null;
  notes: string | null;
}

interface ErrorRow {
  id: string;
  session_id: string;
  category: ErrorCategory;
  severity: Severity;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

interface PointRow {
  recorded_at: number;
  latitude: number;
  longitude: number;
  speed_kmh: number | null;
}

interface MockRow {
  id: string;
  session_id: string;
  minor_count: number;
  serious_count: number;
  result: MockExam['result'];
  created_at: string;
}

const toSession = (row: SessionRow): Session => ({
  id: row.id,
  kind: row.kind,
  stage: isStageNumber(row.stage) ? row.stage : 1,
  routeId: row.route_id,
  startedAt: row.started_at,
  endedAt: row.ended_at,
  distanceM: row.distance_m,
  durationS: row.duration_s,
  avgSpeedKmh: row.avg_speed_kmh,
  maxSpeedKmh: row.max_speed_kmh,
  rating:
    row.rating_calm && row.rating_control && row.rating_attention
      ? { calm: row.rating_calm, control: row.rating_control, attention: row.rating_attention }
      : null,
  notes: row.notes,
});

const toError = (row: ErrorRow): SessionError => ({
  id: row.id,
  sessionId: row.session_id,
  category: row.category,
  severity: row.severity,
  location: row.latitude !== null && row.longitude !== null ? { latitude: row.latitude, longitude: row.longitude } : null,
  createdAt: row.created_at,
});

const toPoint = (row: PointRow): TrackPoint => ({
  latitude: row.latitude,
  longitude: row.longitude,
  recordedAt: row.recorded_at,
  speedKmh: row.speed_kmh,
});

const toMock = (row: MockRow): MockExam => ({
  id: row.id,
  sessionId: row.session_id,
  minor: row.minor_count,
  serious: row.serious_count,
  result: row.result,
  createdAt: row.created_at,
});

/** GPS fixes worse than this are kept for the drawing but not for distance. */
const MAX_ACCURACY_M = 40;

export interface NewPoint {
  recordedAt: number;
  latitude: number;
  longitude: number;
  speedKmh: number | null;
  accuracy: number | null;
}

export const sessionRepository = {
  start: async (kind: SessionKind, stage: StageNumber, routeId: string | null = null): Promise<string> => {
    const id = newId();
    await db().runAsync(
      'INSERT INTO sessions (id, kind, stage, route_id, started_at) VALUES (?, ?, ?, ?, ?)',
      id,
      kind,
      stage,
      routeId,
      new Date().toISOString(),
    );
    return id;
  },

  /** Called from the background location task: must be cheap and idempotent. */
  addPoints: async (sessionId: string, points: NewPoint[]) => {
    if (!points.length) return;
    // One statement is atomic on its own, so no transaction to collide with others.
    const placeholders = points.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
    const values = points.flatMap((p) => [sessionId, p.recordedAt, p.latitude, p.longitude, p.speedKmh, p.accuracy]);
    await db().runAsync(
      `INSERT OR IGNORE INTO session_points (session_id, recorded_at, latitude, longitude, speed_kmh, accuracy) VALUES ${placeholders}`,
      ...values,
    );
  },

  logError: async (
    sessionId: string,
    category: ErrorCategory,
    severity: Severity,
    location: { latitude: number; longitude: number } | null,
  ): Promise<string> => {
    const id = newId();
    await db().runAsync(
      'INSERT INTO session_errors (id, session_id, category, severity, latitude, longitude, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      id,
      sessionId,
      category,
      severity,
      location?.latitude ?? null,
      location?.longitude ?? null,
      new Date().toISOString(),
    );
    return id;
  },

  undoError: async (errorId: string) => {
    await db().runAsync('DELETE FROM session_errors WHERE id = ?', errorId);
  },

  errorsOf: async (sessionId: string): Promise<SessionError[]> => {
    const rows = await db().getAllAsync<ErrorRow>(
      'SELECT * FROM session_errors WHERE session_id = ? ORDER BY created_at',
      sessionId,
    );
    return rows.map(toError);
  },

  /** The live distance while driving. */
  liveStats: async (sessionId: string) => {
    const rows = await db().getAllAsync<PointRow & { accuracy: number | null }>(
      'SELECT recorded_at, latitude, longitude, speed_kmh, accuracy FROM session_points WHERE session_id = ? ORDER BY recorded_at',
      sessionId,
    );
    const good = rows.filter((r) => r.accuracy === null || r.accuracy <= MAX_ACCURACY_M);
    const last = rows[rows.length - 1];
    return {
      distanceM: pathLengthMeters(good),
      speedKmh: last?.speed_kmh ?? null,
      lastFixAt: last?.recorded_at ?? null,
      last: last ? { latitude: last.latitude, longitude: last.longitude } : null,
    };
  },

  /** Ends the session and stores its totals. A mock session also gets its mock exam row. */
  finish: async (sessionId: string): Promise<{ mockExamId: string | null }> => {
    const database = db();
    const session = await database.getFirstAsync<SessionRow>('SELECT * FROM sessions WHERE id = ?', sessionId);
    if (!session) throw new Error('Session not found');
    const points = await database.getAllAsync<PointRow & { accuracy: number | null }>(
      'SELECT recorded_at, latitude, longitude, speed_kmh, accuracy FROM session_points WHERE session_id = ? ORDER BY recorded_at',
      sessionId,
    );
    const good = points.filter((p) => p.accuracy === null || p.accuracy <= MAX_ACCURACY_M);
    const endedAt = new Date();
    const durationS = Math.max(0, Math.round((endedAt.getTime() - new Date(session.started_at).getTime()) / 1000));
    const distanceM = Math.round(pathLengthMeters(good));
    const avg = durationS > 0 ? distanceM / 1000 / (durationS / 3600) : 0;
    const max = points.reduce((m, p) => Math.max(m, p.speed_kmh ?? 0), 0);

    let mockExamId: string | null = null;
    await transaction(async (tx) => {
      await tx.runAsync(
        'UPDATE sessions SET ended_at = ?, distance_m = ?, duration_s = ?, avg_speed_kmh = ?, max_speed_kmh = ?, synced_at = NULL WHERE id = ?',
        endedAt.toISOString(),
        distanceM,
        durationS,
        Math.round(avg * 10) / 10,
        Math.round(max),
        sessionId,
      );
      if (session.kind === 'mock') {
        const counts = await tx.getFirstAsync<{ minor: number; serious: number }>(
          `SELECT SUM(severity = 'minor') AS minor, SUM(severity = 'serious') AS serious FROM session_errors WHERE session_id = ?`,
          sessionId,
        );
        const tally = { minor: counts?.minor ?? 0, serious: counts?.serious ?? 0 };
        mockExamId = newId();
        await tx.runAsync(
          'INSERT INTO mock_exams (id, session_id, minor_count, serious_count, result, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          mockExamId,
          sessionId,
          tally.minor,
          tally.serious,
          mockOutcome(tally),
          endedAt.toISOString(),
        );
      } else {
        await tx.runAsync(
          `INSERT INTO stage_progress (stage, sessions_done, unlocked_at) VALUES (?, 1, ?)
           ON CONFLICT(stage) DO UPDATE SET sessions_done = sessions_done + 1, synced_at = NULL`,
          session.stage,
          endedAt.toISOString(),
        );
      }
    });
    return { mockExamId };
  },

  /** Throws away a session that was started by mistake (no distance, no errors). */
  discard: async (sessionId: string) => {
    await transaction(async (tx) => {
      await tx.runAsync('DELETE FROM session_points WHERE session_id = ?', sessionId);
      await tx.runAsync('DELETE FROM session_errors WHERE session_id = ?', sessionId);
      await tx.runAsync('DELETE FROM sessions WHERE id = ?', sessionId);
    });
  },

  rate: async (sessionId: string, rating: TutorRating, notes: string | null) => {
    await db().runAsync(
      'UPDATE sessions SET rating_calm = ?, rating_control = ?, rating_attention = ?, notes = ?, synced_at = NULL WHERE id = ?',
      rating.calm,
      rating.control,
      rating.attention,
      notes?.trim() || null,
      sessionId,
    );
  },

  list: async (): Promise<Session[]> => {
    const rows = await db().getAllAsync<SessionRow>(
      'SELECT * FROM sessions WHERE ended_at IS NOT NULL ORDER BY started_at DESC',
    );
    return rows.map(toSession);
  },

  detail: async (sessionId: string): Promise<SessionDetail | null> => {
    const database = db();
    const row = await database.getFirstAsync<SessionRow>('SELECT * FROM sessions WHERE id = ?', sessionId);
    if (!row) return null;
    const [points, errors] = await Promise.all([
      database.getAllAsync<PointRow>(
        'SELECT recorded_at, latitude, longitude, speed_kmh FROM session_points WHERE session_id = ? ORDER BY recorded_at',
        sessionId,
      ),
      sessionRepository.errorsOf(sessionId),
    ]);
    return { ...toSession(row), path: points.map(toPoint), errors };
  },

  /** Most frequent mistake categories in the last sessions. */
  topMistakes: async (limit = 3, sessions = 10) => {
    const rows = await db().getAllAsync<{ category: ErrorCategory; count: number }>(
      `SELECT category, COUNT(*) AS count FROM session_errors
       WHERE session_id IN (SELECT id FROM sessions WHERE ended_at IS NOT NULL ORDER BY started_at DESC LIMIT ?)
       GROUP BY category ORDER BY count DESC LIMIT ?`,
      sessions,
      limit,
    );
    return rows;
  },
};

export const mockExamRepository = {
  /** Newest first. */
  list: async (): Promise<MockExam[]> => {
    const rows = await db().getAllAsync<MockRow>('SELECT * FROM mock_exams ORDER BY created_at DESC');
    return rows.map(toMock);
  },

  detail: async (id: string): Promise<MockExamDetail | null> => {
    const row = await db().getFirstAsync<MockRow>('SELECT * FROM mock_exams WHERE id = ?', id);
    if (!row) return null;
    const session = await sessionRepository.detail(row.session_id);
    if (!session) return null;
    return { ...toMock(row), session };
  },
};
