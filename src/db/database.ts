// On-device user data, stored in SQLite (expo-sqlite).
// Free, open source, offline, and private: nothing leaves the phone.
// The exercise catalogue itself ships as code in src/data; SQLite only holds
// what the user creates: settings, favourites and session history.

import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'breathguru.db';
const SCHEMA_VERSION = 3;

export async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;

  if (version === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS favorites (
        exercise_id TEXT PRIMARY KEY NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        exercise_id TEXT NOT NULL,
        variant_id TEXT,
        guru_id TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        duration_seconds INTEGER NOT NULL,
        rounds_completed INTEGER NOT NULL,
        rounds_planned INTEGER NOT NULL,
        completed INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS sessions_started_at ON sessions (started_at DESC);
    `);
    version = 1;
  }
  if (version === 1) {
    // Heart rate from a Bluetooth monitor, when one was connected (beats per minute).
    await db.execAsync(`
      ALTER TABLE sessions ADD COLUMN hr_start INTEGER;
      ALTER TABLE sessions ADD COLUMN hr_end INTEGER;
      ALTER TABLE sessions ADD COLUMN hr_min INTEGER;
      ALTER TABLE sessions ADD COLUMN hr_avg INTEGER;
    `);
    version = 2;
  }
  if (version === 2) {
    // Simple local profiles (no login): each person's sessions and stats.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      ALTER TABLE sessions ADD COLUMN profile_id INTEGER;
      CREATE INDEX IF NOT EXISTS sessions_profile ON sessions (profile_id, started_at DESC);
    `);
    version = 3;
  }
  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

// ---- Settings ----------------------------------------------------------

export interface Settings {
  guruId: string;
  voice: boolean;
  counting: boolean;
  haptics: boolean;
  /** Set once the user has acknowledged the health notice. */
  acceptedNotice: boolean;
  /** The breath level the user practises at; each practice opens on that level's cycle. */
  level: 'beginner' | 'intermediate' | 'advanced';
  /** The paired heart monitor ('' for none, 'sim' for the simulated one); reconnected when a session starts. */
  hrDevice: string;
  /** The active profile's id ('' when none has been made). */
  profileId: string;
  /** Where sessions take place: 'journey' flows through every world, or a world's index to stay there. */
  world: string;
}

export const DEFAULT_SETTINGS: Settings = { guruId: 'anadriya', voice: true, counting: true, haptics: true, acceptedNotice: false, level: 'beginner', hrDevice: '', profileId: '', world: 'journey' };

export async function loadSettings(db: SQLiteDatabase): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const s: Settings = { ...DEFAULT_SETTINGS };
  for (const { key, value } of rows) {
    if (key === 'guruId') s.guruId = value;
    else if (key === 'hrDevice') s.hrDevice = value;
    else if (key === 'profileId') s.profileId = value;
    else if (key === 'world') s.world = value;
    else if (key === 'level' && (value === 'beginner' || value === 'intermediate' || value === 'advanced')) s.level = value;
    else if (key in s) (s as unknown as Record<string, boolean>)[key] = value === '1';
  }
  return s;
}

export async function saveSetting<K extends keyof Settings>(db: SQLiteDatabase, key: K, value: Settings[K]): Promise<void> {
  const v = typeof value === 'boolean' ? (value ? '1' : '0') : String(value);
  await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, v]);
}

// ---- Favourites --------------------------------------------------------

export async function loadFavorites(db: SQLiteDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ exercise_id: string }>('SELECT exercise_id FROM favorites');
  return new Set(rows.map((r) => r.exercise_id));
}

export async function setFavorite(db: SQLiteDatabase, exerciseId: string, on: boolean): Promise<void> {
  if (on) await db.runAsync('INSERT OR IGNORE INTO favorites (exercise_id, created_at) VALUES (?, ?)', [exerciseId, Date.now()]);
  else await db.runAsync('DELETE FROM favorites WHERE exercise_id = ?', [exerciseId]);
}

// ---- Session history ---------------------------------------------------

export interface SessionRecord {
  id: number;
  exercise_id: string;
  variant_id: string | null;
  guru_id: string;
  started_at: number;
  duration_seconds: number;
  rounds_completed: number;
  rounds_planned: number;
  completed: number;
  hr_start?: number | null;
  hr_end?: number | null;
  hr_min?: number | null;
  hr_avg?: number | null;
  profile_id?: number | null;
}

export async function recordSession(db: SQLiteDatabase, s: Omit<SessionRecord, 'id'>): Promise<void> {
  await db.runAsync(
    `INSERT INTO sessions (exercise_id, variant_id, guru_id, started_at, duration_seconds, rounds_completed, rounds_planned, completed,
       hr_start, hr_end, hr_min, hr_avg, profile_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [s.exercise_id, s.variant_id, s.guru_id, s.started_at, s.duration_seconds, s.rounds_completed, s.rounds_planned, s.completed,
     s.hr_start ?? null, s.hr_end ?? null, s.hr_min ?? null, s.hr_avg ?? null, s.profile_id ?? null],
  );
}

/** SQL filter for one profile's sessions (null: sessions made before any profile existed). */
const byProfile = (profileId: number | null) => (profileId == null ? 'profile_id IS NULL' : 'profile_id = ' + Math.floor(profileId));

export async function recentSessions(db: SQLiteDatabase, limit = 50, profileId: number | null = null): Promise<SessionRecord[]> {
  return db.getAllAsync<SessionRecord>(`SELECT * FROM sessions WHERE ${byProfile(profileId)} ORDER BY started_at DESC LIMIT ?`, [limit]);
}

export interface Stats {
  sessions: number;
  minutes: number;
  streakDays: number;
}

export async function loadStats(db: SQLiteDatabase, profileId: number | null = null): Promise<Stats> {
  const where = byProfile(profileId);
  const totals = await db.getFirstAsync<{ n: number; secs: number | null }>(`SELECT COUNT(*) AS n, SUM(duration_seconds) AS secs FROM sessions WHERE ${where}`);
  const days = await db.getAllAsync<{ day: string }>(
    `SELECT DISTINCT date(started_at / 1000, 'unixepoch', 'localtime') AS day FROM sessions WHERE ${where} ORDER BY day DESC LIMIT 400`,
  );
  return { sessions: totals?.n ?? 0, minutes: Math.round((totals?.secs ?? 0) / 60), streakDays: streakFromDays(days.map((d) => d.day)) };
}

/** Consecutive days with practice, counting back from today (or yesterday). */
export function streakFromDays(daysDesc: string[], today = new Date()): number {
  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const set = new Set(daysDesc);
  const cursor = new Date(today);
  if (!set.has(fmt(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (set.has(fmt(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// ---- Profiles ----------------------------------------------------------

export interface Profile {
  id: number;
  name: string;
  created_at: number;
}

export async function loadProfiles(db: SQLiteDatabase): Promise<Profile[]> {
  return db.getAllAsync<Profile>('SELECT * FROM profiles ORDER BY created_at ASC');
}

/** Adds a person. The first profile also takes any sessions recorded before profiles existed. */
export async function addProfile(db: SQLiteDatabase, name: string): Promise<Profile> {
  const created_at = Date.now();
  const r = await db.runAsync('INSERT INTO profiles (name, created_at) VALUES (?, ?)', [name.trim(), created_at]);
  const id = Number(r.lastInsertRowId);
  const count = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM profiles');
  if (count?.n === 1) await db.runAsync('UPDATE sessions SET profile_id = ? WHERE profile_id IS NULL', [id]);
  return { id, name: name.trim(), created_at };
}

export async function renameProfile(db: SQLiteDatabase, id: number, name: string): Promise<void> {
  await db.runAsync('UPDATE profiles SET name = ? WHERE id = ?', [name.trim(), id]);
}

/** Removes a person and their sessions. */
export async function removeProfile(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM sessions WHERE profile_id = ?', [id]);
  await db.runAsync('DELETE FROM profiles WHERE id = ?', [id]);
}
