import * as SQLite from 'expo-sqlite';

/**
 * The device database: the source of truth for everything the learner does (§3.5 offline-first).
 * A session log is never lost; rows carry `synced_at` so they can be pushed to Supabase later
 * without duplicates (their ids are client-generated and unique).
 *
 * Migrations run in order, tracked by PRAGMA user_version. Never edit a shipped migration.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS learner (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    birth_year INTEGER,
    has_tutor INTEGER NOT NULL DEFAULT 0,
    tutor_name TEXT,
    imt_notified_at TEXT,
    school_name TEXT,
    exam_center_id TEXT,
    gearbox TEXT NOT NULL CHECK (gearbox IN ('manual','automatic')),
    confidence TEXT NOT NULL,
    current_stage INTEGER NOT NULL DEFAULT 1,
    plan TEXT NOT NULL DEFAULT 'free',
    safety_accepted_at TEXT,
    invite_code TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    synced_at TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('practice','mock')),
    stage INTEGER NOT NULL,
    route_id TEXT,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    distance_m INTEGER NOT NULL DEFAULT 0,
    duration_s INTEGER NOT NULL DEFAULT 0,
    avg_speed_kmh REAL NOT NULL DEFAULT 0,
    max_speed_kmh REAL NOT NULL DEFAULT 0,
    rating_calm INTEGER,
    rating_control INTEGER,
    rating_attention INTEGER,
    notes TEXT,
    synced_at TEXT
  );
  CREATE INDEX IF NOT EXISTS sessions_started ON sessions (started_at DESC);
  CREATE TABLE IF NOT EXISTS session_points (
    session_id TEXT NOT NULL,
    recorded_at INTEGER NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    speed_kmh REAL,
    accuracy REAL,
    PRIMARY KEY (session_id, recorded_at)
  );
  CREATE TABLE IF NOT EXISTS session_errors (
    id TEXT PRIMARY KEY NOT NULL,
    session_id TEXT NOT NULL,
    category TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('minor','serious')),
    latitude REAL,
    longitude REAL,
    created_at TEXT NOT NULL,
    synced_at TEXT
  );
  CREATE INDEX IF NOT EXISTS session_errors_session ON session_errors (session_id);
  CREATE TABLE IF NOT EXISTS mock_exams (
    id TEXT PRIMARY KEY NOT NULL,
    session_id TEXT NOT NULL,
    minor_count INTEGER NOT NULL,
    serious_count INTEGER NOT NULL,
    result TEXT NOT NULL,
    created_at TEXT NOT NULL,
    synced_at TEXT
  );
  CREATE TABLE IF NOT EXISTS stage_progress (
    stage INTEGER PRIMARY KEY NOT NULL,
    sessions_done INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    unlocked_at TEXT,
    synced_at TEXT
  );
  `,
  // 2 — theory ("código") study: progress, spaced repetition and gamification (§4.13).
  `
  CREATE TABLE IF NOT EXISTS theory_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    xp INTEGER NOT NULL DEFAULT 0,
    daily_goal INTEGER NOT NULL DEFAULT 50,
    current_streak INTEGER NOT NULL DEFAULT 0,
    longest_streak INTEGER NOT NULL DEFAULT 0,
    last_goal_date TEXT,
    feedback TEXT NOT NULL DEFAULT 'instant' CHECK (feedback IN ('instant', 'end'))
  );
  INSERT OR IGNORE INTO theory_profile (id) VALUES (1);
  CREATE TABLE IF NOT EXISTS theory_cards (
    question_id TEXT PRIMARY KEY NOT NULL,
    box INTEGER NOT NULL DEFAULT 1,
    due_at INTEGER NOT NULL DEFAULT 0,
    seen INTEGER NOT NULL DEFAULT 0,
    correct INTEGER NOT NULL DEFAULT 0,
    favorite INTEGER NOT NULL DEFAULT 0,
    last_answered_at INTEGER,
    last_rewarded_day TEXT
  );
  CREATE TABLE IF NOT EXISTS theory_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    mode TEXT NOT NULL,
    topic TEXT,
    fixed_test INTEGER,
    question_ids TEXT NOT NULL,
    started_at TEXT NOT NULL,
    finished_at TEXT,
    correct INTEGER NOT NULL DEFAULT 0,
    wrong INTEGER NOT NULL DEFAULT 0,
    passed INTEGER,
    xp INTEGER NOT NULL DEFAULT 0,
    synced_at TEXT
  );
  CREATE INDEX IF NOT EXISTS theory_sessions_started ON theory_sessions (started_at DESC);
  CREATE TABLE IF NOT EXISTS theory_answers (
    session_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    chosen TEXT NOT NULL,
    correct INTEGER NOT NULL,
    xp INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    PRIMARY KEY (session_id, question_id)
  );
  CREATE TABLE IF NOT EXISTS theory_daily_xp (
    day TEXT PRIMARY KEY NOT NULL,
    xp INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS theory_achievements (
    id TEXT PRIMARY KEY NOT NULL,
    unlocked_at TEXT NOT NULL
  );
  `,
  // 3: tutor review of the AI-suggested theory answers (exported as JSON, see scripts/theory)
  `
  CREATE TABLE IF NOT EXISTS theory_reviews (
    question_id TEXT PRIMARY KEY NOT NULL,
    verdict TEXT NOT NULL,
    answer TEXT,
    note TEXT,
    reviewed_at TEXT NOT NULL
  );
  `,
  // 4: critical points and routes per exam centre, cached from Supabase for offline use
  `
  CREATE TABLE IF NOT EXISTS exam_center_content (
    center_id TEXT PRIMARY KEY NOT NULL,
    json TEXT NOT NULL,
    fetched_at TEXT NOT NULL
  );
  `,
];

let instance: SQLite.SQLiteDatabase | null = null;

export function db(): SQLite.SQLiteDatabase {
  if (instance) return instance;
  const database = SQLite.openDatabaseSync('pendura.db');
  database.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = database.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  for (let index = version; index < MIGRATIONS.length; index += 1) {
    database.withTransactionSync(() => {
      database.execSync(MIGRATIONS[index]!);
      database.execSync(`PRAGMA user_version = ${index + 1}`);
    });
  }
  instance = database;
  return database;
}

/**
 * Runs `task` in its own exclusive transaction. Use the `tx` it receives for every query inside:
 * a plain `withTransactionAsync` shares the connection, so a concurrent write (the background
 * GPS task) would land inside it or break it.
 */
export function transaction(task: (tx: SQLite.SQLiteDatabase) => Promise<void>): Promise<void> {
  return db().withExclusiveTransactionAsync((tx) => task(tx));
}

/** Wipes every table (account deletion, GDPR §4.9). */
export async function wipeDatabase() {
  await db().execAsync(
    'DELETE FROM session_points; DELETE FROM session_errors; DELETE FROM mock_exams; DELETE FROM sessions; DELETE FROM stage_progress; DELETE FROM learner; ' +
      'DELETE FROM theory_cards; DELETE FROM theory_sessions; DELETE FROM theory_answers; DELETE FROM theory_daily_xp; DELETE FROM theory_achievements; ' +
      "UPDATE theory_profile SET xp = 0, current_streak = 0, longest_streak = 0, last_goal_date = NULL;",
  );
}
