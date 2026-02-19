import * as SQLite from 'expo-sqlite';

let db = null;

export async function getDatabase() {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('barakah.db');
  await runMigrations(db);
  return db;
}

async function runMigrations(database) {
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS salah_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      prayer TEXT NOT NULL,
      fard INTEGER DEFAULT 0,
      sunnah INTEGER DEFAULT 0,
      sunnah_before INTEGER DEFAULT 0,
      sunnah_after INTEGER DEFAULT 0,
      witr INTEGER DEFAULT 0,
      UNIQUE(date, prayer)
    );

    CREATE TABLE IF NOT EXISTS extra_prayers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      tarawih INTEGER DEFAULT 0,
      tahajjud INTEGER DEFAULT 0,
      tarawih_rakats INTEGER DEFAULT 0,
      tahajjud_rakats INTEGER DEFAULT 0,
      nafl INTEGER DEFAULT 0,
      nafl_rakats INTEGER DEFAULT 0,
      UNIQUE(date)
    );

    CREATE TABLE IF NOT EXISTS roza_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL UNIQUE,
      status TEXT DEFAULT 'none'
    );

    CREATE TABLE IF NOT EXISTS quran_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      surah_start TEXT,
      ayat_start INTEGER,
      surah_end TEXT,
      ayat_end INTEGER,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS dhikr_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      dhikr_name TEXT NOT NULL,
      count INTEGER DEFAULT 0,
      goal INTEGER DEFAULT 33,
      UNIQUE(date, dhikr_name)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  // Migration: add new columns to salah_log if they don't exist
  try {
    const tableInfo = await database.getAllAsync("PRAGMA table_info(salah_log)");
    const columnNames = tableInfo.map(c => c.name);

    if (!columnNames.includes('sunnah_before')) {
      await database.execAsync('ALTER TABLE salah_log ADD COLUMN sunnah_before INTEGER DEFAULT 0');
    }
    if (!columnNames.includes('sunnah_after')) {
      await database.execAsync('ALTER TABLE salah_log ADD COLUMN sunnah_after INTEGER DEFAULT 0');
    }
    if (!columnNames.includes('witr')) {
      await database.execAsync('ALTER TABLE salah_log ADD COLUMN witr INTEGER DEFAULT 0');
    }
  } catch (e) {
    console.warn('Migration warning:', e);
  }

  // Migration: add new columns to extra_prayers for rakat tracking and nafl
  try {
    const extraInfo = await database.getAllAsync("PRAGMA table_info(extra_prayers)");
    const extraColumns = extraInfo.map(c => c.name);

    if (!extraColumns.includes('tarawih_rakats')) {
      await database.execAsync('ALTER TABLE extra_prayers ADD COLUMN tarawih_rakats INTEGER DEFAULT 0');
    }
    if (!extraColumns.includes('tahajjud_rakats')) {
      await database.execAsync('ALTER TABLE extra_prayers ADD COLUMN tahajjud_rakats INTEGER DEFAULT 0');
    }
    if (!extraColumns.includes('nafl')) {
      await database.execAsync('ALTER TABLE extra_prayers ADD COLUMN nafl INTEGER DEFAULT 0');
    }
    if (!extraColumns.includes('nafl_rakats')) {
      await database.execAsync('ALTER TABLE extra_prayers ADD COLUMN nafl_rakats INTEGER DEFAULT 0');
    }
  } catch (e) {
    console.warn('Extra prayers migration warning:', e);
  }
}

export async function closeDatabase() {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}
