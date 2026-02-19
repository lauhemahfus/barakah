import { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { getTimeUntil } from '../utils/dateHelpers';

const PRAYER_LABELS = {
  fajr: 'Fajr',
  sunrise: 'Sunrise',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

export function usePrayerTimes() {
  const { prayerTimes, calculatePrayerTimes } = useApp();

  // Cache tomorrow's fajr time string to avoid creating new Date objects each render
  const tomorrowFajr = useMemo(() => {
    if (!prayerTimes) return null;
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowTimes = calculatePrayerTimes(tomorrow);
      return tomorrowTimes?.fajr || null;
    } catch (e) {
      return null;
    }
  }, [prayerTimes, calculatePrayerTimes]);

  const result = useMemo(() => {
    if (!prayerTimes) {
      return { prayerTimesList: [], currentPrayer: null, nextPrayer: null };
    }

    const now = new Date();
    const times = [
      { key: 'fajr', time: prayerTimes.fajr },
      { key: 'sunrise', time: prayerTimes.sunrise },
      { key: 'dhuhr', time: prayerTimes.dhuhr },
      { key: 'asr', time: prayerTimes.asr },
      { key: 'maghrib', time: prayerTimes.maghrib },
      { key: 'isha', time: prayerTimes.isha },
    ];

    // Prayer times list
    const prayerTimesList = times.map((t) => ({
      key: t.key,
      label: PRAYER_LABELS[t.key],
      time: t.time,
    }));

    // Current prayer
    let current = null;
    for (const t of times) {
      if (now >= t.time) {
        current = t;
      }
    }
    const currentPrayer = current
      ? { key: current.key, label: PRAYER_LABELS[current.key], time: current.time }
      : null;

    // Next prayer
    let nextPrayer = null;
    for (const t of times) {
      if (now < t.time) {
        nextPrayer = { key: t.key, label: PRAYER_LABELS[t.key], time: t.time };
        break;
      }
    }

    // After Isha — use cached tomorrow's Fajr
    if (!nextPrayer) {
      nextPrayer = { key: 'fajr', label: 'Fajr (Tomorrow)', time: tomorrowFajr };
    }

    return { prayerTimesList, currentPrayer, nextPrayer };
  }, [prayerTimes, tomorrowFajr]);

  return result;
}

export function useCountdown(targetDate) {
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!targetDate) {
      setCountdown({ hours: 0, minutes: 0, seconds: 0 });
      return;
    }

    const update = () => {
      const result = getTimeUntil(targetDate);
      setCountdown(result);
    };

    update();
    intervalRef.current = setInterval(update, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [targetDate]);

  return countdown;
}
