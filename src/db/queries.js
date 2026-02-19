import { getDatabase } from './database';
import dayjs from 'dayjs';

// ─── SETTINGS ────────────────────────────────────────────

export async function getSetting(key) {
  const db = await getDatabase();
  const row = await db.getFirstAsync('SELECT value FROM settings WHERE key = ?', [key]);
  return row ? row.value : null;
}

export async function setSetting(key, value) {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    [key, value]
  );
}

export async function getAllSettings() {
  const db = await getDatabase();
  const rows = await db.getAllAsync('SELECT * FROM settings');
  const settings = {};
  rows.forEach((row) => {
    settings[row.key] = row.value;
  });
  return settings;
}

// ─── SALAH LOG ───────────────────────────────────────────

export async function getSalahForDate(date) {
  const db = await getDatabase();
  return await db.getAllAsync('SELECT * FROM salah_log WHERE date = ?', [date]);
}

export async function toggleSalah(date, prayer, field) {
  const db = await getDatabase();
  const existing = await db.getFirstAsync(
    'SELECT * FROM salah_log WHERE date = ? AND prayer = ?',
    [date, prayer]
  );
  if (existing) {
    const newValue = existing[field] === 1 ? 0 : 1;
    await db.runAsync(
      `UPDATE salah_log SET ${field} = ? WHERE date = ? AND prayer = ?`,
      [newValue, date, prayer]
    );
    return newValue;
  } else {
    const values = { fard: 0, sunnah: 0, sunnah_before: 0, sunnah_after: 0, witr: 0 };
    values[field] = 1;
    await db.runAsync(
      'INSERT INTO salah_log (date, prayer, fard, sunnah, sunnah_before, sunnah_after, witr) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [date, prayer, values.fard, values.sunnah, values.sunnah_before, values.sunnah_after, values.witr]
    );
    return 1;
  }
}

export async function getSalahRange(startDate, endDate) {
  const db = await getDatabase();
  return await db.getAllAsync(
    'SELECT * FROM salah_log WHERE date >= ? AND date <= ? ORDER BY date',
    [startDate, endDate]
  );
}

// ─── EXTRA PRAYERS ───────────────────────────────────────

export async function getExtraPrayersForDate(date) {
  const db = await getDatabase();
  return await db.getFirstAsync('SELECT * FROM extra_prayers WHERE date = ?', [date]);
}

export async function toggleExtraPrayer(date, field) {
  const db = await getDatabase();
  const existing = await db.getFirstAsync(
    'SELECT * FROM extra_prayers WHERE date = ?',
    [date]
  );
  if (existing) {
    const newValue = existing[field] === 1 ? 0 : 1;
    await db.runAsync(
      `UPDATE extra_prayers SET ${field} = ? WHERE date = ?`,
      [newValue, date]
    );
    return newValue;
  } else {
    const tarawih = field === 'tarawih' ? 1 : 0;
    const tahajjud = field === 'tahajjud' ? 1 : 0;
    const nafl = field === 'nafl' ? 1 : 0;
    await db.runAsync(
      'INSERT INTO extra_prayers (date, tarawih, tahajjud, nafl) VALUES (?, ?, ?, ?)',
      [date, tarawih, tahajjud, nafl]
    );
    return 1;
  }
}

export async function updateExtraPrayerRakats(date, field, rakats) {
  const db = await getDatabase();
  const existing = await db.getFirstAsync(
    'SELECT * FROM extra_prayers WHERE date = ?',
    [date]
  );
  if (existing) {
    await db.runAsync(
      `UPDATE extra_prayers SET ${field} = ? WHERE date = ?`,
      [rakats, date]
    );
  } else {
    const values = { tarawih: 0, tahajjud: 0, nafl: 0, tarawih_rakats: 0, tahajjud_rakats: 0, nafl_rakats: 0 };
    values[field] = rakats;
    await db.runAsync(
      'INSERT INTO extra_prayers (date, tarawih, tahajjud, nafl, tarawih_rakats, tahajjud_rakats, nafl_rakats) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [date, values.tarawih, values.tahajjud, values.nafl, values.tarawih_rakats, values.tahajjud_rakats, values.nafl_rakats]
    );
  }
}

// ─── ROZA LOG ────────────────────────────────────────────

export async function getRozaForDate(date) {
  const db = await getDatabase();
  return await db.getFirstAsync('SELECT * FROM roza_log WHERE date = ?', [date]);
}

export async function setRozaStatus(date, status) {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT OR REPLACE INTO roza_log (date, status) VALUES (?, ?)',
    [date, status]
  );
}

export async function getRozaRange(startDate, endDate) {
  const db = await getDatabase();
  return await db.getAllAsync(
    'SELECT * FROM roza_log WHERE date >= ? AND date <= ? ORDER BY date',
    [startDate, endDate]
  );
}

// ─── QURAN LOG ───────────────────────────────────────────

export async function getQuranForDate(date) {
  const db = await getDatabase();
  return await db.getAllAsync('SELECT * FROM quran_log WHERE date = ? ORDER BY id DESC', [date]);
}

export async function addQuranEntry(date, surahStart, ayatStart, surahEnd, ayatEnd, notes = '') {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO quran_log (date, surah_start, ayat_start, surah_end, ayat_end, notes) VALUES (?, ?, ?, ?, ?, ?)',
    [date, surahStart, ayatStart, surahEnd, ayatEnd, notes]
  );
}

export async function deleteQuranEntry(id) {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM quran_log WHERE id = ?', [id]);
}

export async function getQuranRange(startDate, endDate) {
  const db = await getDatabase();
  return await db.getAllAsync(
    'SELECT * FROM quran_log WHERE date >= ? AND date <= ? ORDER BY date',
    [startDate, endDate]
  );
}

// ─── DHIKR LOG ───────────────────────────────────────────

export async function getDhikrForDate(date) {
  const db = await getDatabase();
  return await db.getAllAsync('SELECT * FROM dhikr_log WHERE date = ?', [date]);
}

export async function incrementDhikr(date, dhikrName, goal) {
  const db = await getDatabase();
  const existing = await db.getFirstAsync(
    'SELECT * FROM dhikr_log WHERE date = ? AND dhikr_name = ?',
    [date, dhikrName]
  );
  if (existing) {
    const newCount = existing.count + 1;
    await db.runAsync(
      'UPDATE dhikr_log SET count = ? WHERE date = ? AND dhikr_name = ?',
      [newCount, date, dhikrName]
    );
    return newCount;
  } else {
    await db.runAsync(
      'INSERT INTO dhikr_log (date, dhikr_name, count, goal) VALUES (?, ?, ?, ?)',
      [date, dhikrName, 1, goal]
    );
    return 1;
  }
}

export async function resetDhikr(date, dhikrName) {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE dhikr_log SET count = 0 WHERE date = ? AND dhikr_name = ?',
    [date, dhikrName]
  );
}

export async function getDhikrRange(startDate, endDate) {
  const db = await getDatabase();
  return await db.getAllAsync(
    'SELECT * FROM dhikr_log WHERE date >= ? AND date <= ? ORDER BY date',
    [startDate, endDate]
  );
}

export async function getWeeklyHeatmapData(startDate, endDate) {
  const db = await getDatabase();
  const salah = await db.getAllAsync(
    'SELECT date, SUM(fard) as fardCount FROM salah_log WHERE date >= ? AND date <= ? GROUP BY date',
    [startDate, endDate]
  );
  const dhikr = await db.getAllAsync(
    'SELECT date, SUM(count) as dhikrCount FROM dhikr_log WHERE date >= ? AND date <= ? GROUP BY date',
    [startDate, endDate]
  );
  return { salah, dhikr };
}

export async function updateDhikrGoal(date, dhikrName, goal) {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE dhikr_log SET goal = ? WHERE date = ? AND dhikr_name = ?',
    [goal, date, dhikrName]
  );
}

// ─── STREAK CALCULATION ──────────────────────────────────

export async function getSalahStreak() {
  const db = await getDatabase();
  // Get all dates where all 5 fard prayers were prayed, ordered descending
  const rows = await db.getAllAsync(
    `SELECT date, SUM(fard) as fardCount FROM salah_log 
     GROUP BY date HAVING fardCount = 5 ORDER BY date DESC`
  );
  
  if (rows.length === 0) return { current: 0, best: 0 };
  
  // Calculate current streak (consecutive days ending today or yesterday)
  const todayStr = dayjs().format('YYYY-MM-DD');
  const yesterdayStr = dayjs().subtract(1, 'day').format('YYYY-MM-DD');
  
  let currentStreak = 0;
  let bestStreak = 0;
  let tempStreak = 0;
  
  // Check if streak starts from today or yesterday
  if (rows.length > 0 && (rows[0].date === todayStr || rows[0].date === yesterdayStr)) {
    let prevDate = null;
    for (const row of rows) {
      if (prevDate === null) {
        tempStreak = 1;
      } else {
        const diffDays = dayjs(prevDate).diff(dayjs(row.date), 'day');
        if (diffDays === 1) {
          tempStreak++;
        } else {
          break;
        }
      }
      prevDate = row.date;
    }
    currentStreak = tempStreak;
  }
  
  // Calculate best streak
  tempStreak = 1;
  bestStreak = 1;
  for (let i = 1; i < rows.length; i++) {
    const diffDays = dayjs(rows[i - 1].date).diff(dayjs(rows[i].date), 'day');
    if (diffDays === 1) {
      tempStreak++;
      bestStreak = Math.max(bestStreak, tempStreak);
    } else {
      tempStreak = 1;
    }
  }
  bestStreak = Math.max(bestStreak, currentStreak);
  
  return { current: currentStreak, best: bestStreak };
}

// ─── STATS QUERIES ───────────────────────────────────────

export async function getSalahStats(startDate, endDate) {
  const db = await getDatabase();
  const total = await db.getFirstAsync(
    'SELECT COUNT(*) as total, SUM(fard) as fardDone, SUM(sunnah_before) + SUM(sunnah_after) as sunnahDone FROM salah_log WHERE date >= ? AND date <= ?',
    [startDate, endDate]
  );
  return total;
}

export async function getRozaStats(startDate, endDate) {
  const db = await getDatabase();
  const stats = await db.getFirstAsync(
    `SELECT 
      COUNT(*) as totalDays,
      SUM(CASE WHEN status = 'fasting' THEN 1 ELSE 0 END) as fasting,
      SUM(CASE WHEN status = 'not_fasting' THEN 1 ELSE 0 END) as notFasting,
      SUM(CASE WHEN status = 'exempt' THEN 1 ELSE 0 END) as exempt
    FROM roza_log WHERE date >= ? AND date <= ?`,
    [startDate, endDate]
  );
  return stats;
}

export async function getQuranStats(startDate, endDate) {
  const db = await getDatabase();
  const stats = await db.getFirstAsync(
    'SELECT COUNT(*) as entries, COUNT(DISTINCT date) as daysRead FROM quran_log WHERE date >= ? AND date <= ?',
    [startDate, endDate]
  );
  return stats;
}

export async function getDhikrStats(startDate, endDate) {
  const db = await getDatabase();
  return await db.getAllAsync(
    'SELECT dhikr_name, SUM(count) as totalCount, COUNT(DISTINCT date) as daysActive FROM dhikr_log WHERE date >= ? AND date <= ? GROUP BY dhikr_name',
    [startDate, endDate]
  );
}

// ─── BACKUP & RESTORE ────────────────────────────────────

export async function exportAllData() {
  const db = await getDatabase();
  const salahLog = await db.getAllAsync('SELECT * FROM salah_log');
  const extraPrayers = await db.getAllAsync('SELECT * FROM extra_prayers');
  const rozaLog = await db.getAllAsync('SELECT * FROM roza_log');
  const quranLog = await db.getAllAsync('SELECT * FROM quran_log');
  const dhikrLog = await db.getAllAsync('SELECT * FROM dhikr_log');
  const settings = await db.getAllAsync('SELECT * FROM settings');

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    salah_log: salahLog,
    extra_prayers: extraPrayers,
    roza_log: rozaLog,
    quran_log: quranLog,
    dhikr_log: dhikrLog,
    settings: settings,
  };
}

export async function importAllData(data) {
  const db = await getDatabase();

  await db.execAsync(`
    DELETE FROM salah_log;
    DELETE FROM extra_prayers;
    DELETE FROM roza_log;
    DELETE FROM quran_log;
    DELETE FROM dhikr_log;
    DELETE FROM settings;
  `);

  if (data.salah_log?.length) {
    for (const row of data.salah_log) {
      await db.runAsync(
        'INSERT INTO salah_log (date, prayer, fard, sunnah, sunnah_before, sunnah_after, witr) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [row.date, row.prayer, row.fard, row.sunnah, row.sunnah_before || 0, row.sunnah_after || 0, row.witr || 0]
      );
    }
  }

  if (data.extra_prayers?.length) {
    for (const row of data.extra_prayers) {
      await db.runAsync(
        'INSERT INTO extra_prayers (date, tarawih, tahajjud, tarawih_rakats, tahajjud_rakats, nafl, nafl_rakats) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [row.date, row.tarawih, row.tahajjud, row.tarawih_rakats || 0, row.tahajjud_rakats || 0, row.nafl || 0, row.nafl_rakats || 0]
      );
    }
  }

  if (data.roza_log?.length) {
    for (const row of data.roza_log) {
      await db.runAsync(
        'INSERT INTO roza_log (date, status) VALUES (?, ?)',
        [row.date, row.status]
      );
    }
  }

  if (data.quran_log?.length) {
    for (const row of data.quran_log) {
      await db.runAsync(
        'INSERT INTO quran_log (date, surah_start, ayat_start, surah_end, ayat_end, notes) VALUES (?, ?, ?, ?, ?, ?)',
        [row.date, row.surah_start, row.ayat_start, row.surah_end, row.ayat_end, row.notes]
      );
    }
  }

  if (data.dhikr_log?.length) {
    for (const row of data.dhikr_log) {
      await db.runAsync(
        'INSERT INTO dhikr_log (date, dhikr_name, count, goal) VALUES (?, ?, ?, ?)',
        [row.date, row.dhikr_name, row.count, row.goal]
      );
    }
  }

  if (data.settings?.length) {
    for (const row of data.settings) {
      await db.runAsync(
        'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
        [row.key, row.value]
      );
    }
  }
}

export async function resetAllData() {
  const db = await getDatabase();
  await db.execAsync(`
    DELETE FROM salah_log;
    DELETE FROM extra_prayers;
    DELETE FROM roza_log;
    DELETE FROM quran_log;
    DELETE FROM dhikr_log;
    DELETE FROM settings;
  `);
}
