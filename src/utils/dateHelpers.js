import dayjs from 'dayjs';

export function getToday() {
  return dayjs().format('YYYY-MM-DD');
}

export function formatDate(date, format = 'DD MMM YYYY') {
  return dayjs(date).format(format);
}

export function formatTime(date) {
  return dayjs(date).format('h:mm A');
}

export function formatTimeFromDate(dateObj) {
  if (!dateObj) return '--:--';
  const d = dayjs(dateObj);
  return d.format('h:mm A');
}

export function getDaysDiff(start, end) {
  return dayjs(end).diff(dayjs(start), 'day');
}

export function getStartOfWeek() {
  return dayjs().startOf('week').format('YYYY-MM-DD');
}

export function getStartOfMonth() {
  return dayjs().startOf('month').format('YYYY-MM-DD');
}

export function getStartOfYear() {
  return dayjs().startOf('year').format('YYYY-MM-DD');
}

export function getEndOfDay() {
  return dayjs().endOf('day').format('YYYY-MM-DD');
}

export function addDays(date, days) {
  return dayjs(date).add(days, 'day').format('YYYY-MM-DD');
}

export function subtractDays(date, days) {
  return dayjs(date).subtract(days, 'day').format('YYYY-MM-DD');
}

export function getHijriDate(date = new Date()) {
  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return formatter.format(date);
  } catch (e) {
    return '';
  }
}

export function getGregorianDate(date = new Date()) {
  return dayjs(date).format('dddd, D MMMM YYYY');
}

export function getDateArray(startDate, endDate) {
  const dates = [];
  let current = dayjs(startDate);
  const end = dayjs(endDate);
  while (current.isBefore(end) || current.isSame(end, 'day')) {
    dates.push(current.format('YYYY-MM-DD'));
    current = current.add(1, 'day');
  }
  return dates;
}

export function getTimeUntil(targetDate) {
  const now = dayjs();
  const target = dayjs(targetDate);
  const diff = target.diff(now, 'second');

  if (diff <= 0) return { hours: 0, minutes: 0, seconds: 0, total: 0 };

  const hours = Math.floor(diff / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  const seconds = diff % 60;

  return { hours, minutes, seconds, total: diff };
}

export function formatCountdown(hours, minutes, seconds) {
  const h = String(hours).padStart(2, '0');
  const m = String(minutes).padStart(2, '0');
  const s = String(seconds).padStart(2, '0');
  return `${h}:${m}:${s}`;
}
