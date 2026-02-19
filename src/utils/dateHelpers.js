import dayjs from 'dayjs';

// Global hijri adjustment (set from settings)
let _hijriAdjustment = 0;

export function setHijriAdjustment(days) {
  _hijriAdjustment = days;
}

export function getHijriAdjustment() {
  return _hijriAdjustment;
}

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
    // Apply hijri adjustment
    const adjustedDate = new Date(date);
    adjustedDate.setDate(adjustedDate.getDate() + _hijriAdjustment);
    
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return formatter.format(adjustedDate);
  } catch (e) {
    return '';
  }
}

export function getHijriDateBangla(date = new Date()) {
  try {
    const adjustedDate = new Date(date);
    adjustedDate.setDate(adjustedDate.getDate() + _hijriAdjustment);
    
    // Get the parts in English first
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(adjustedDate);
    
    const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    const hijriMonthsBn = {
      'Muharram': 'মুহাররম',
      'Safar': 'সফর',
      'Rabiʻ I': 'রবিউল আউয়াল',
      'Rabiʻ II': 'রবিউস সানি',
      'Jumada I': 'জুমাদাল উলা',
      'Jumada II': 'জুমাদাস সানি',
      'Rajab': 'রজব',
      'Shaʻban': 'শাবান',
      'Ramadan': 'রমজান',
      'Shawwal': 'শাওয়াল',
      'Dhuʻl-Qiʻdah': 'জিলকদ',
      'Dhuʻl-Hijjah': 'জিলহজ্জ',
    };
    
    let day = '', month = '', year = '';
    for (const part of parts) {
      if (part.type === 'day') day = part.value.replace(/[0-9]/g, d => banglaDigits[parseInt(d)]);
      if (part.type === 'month') month = hijriMonthsBn[part.value] || part.value;
      if (part.type === 'year') year = part.value.replace(/[0-9]/g, d => banglaDigits[parseInt(d)]);
    }
    
    return `${month} ${day}, ${year} হিজরি`;
  } catch (e) {
    return '';
  }
}

export function getGregorianDateBangla(date = new Date()) {
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  const banglaDays = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const banglaMonths = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  
  const d = dayjs(date);
  const dayName = banglaDays[d.day()];
  const dayNum = String(d.date()).replace(/[0-9]/g, dig => banglaDigits[parseInt(dig)]);
  const monthName = banglaMonths[d.month()];
  const year = String(d.year()).replace(/[0-9]/g, dig => banglaDigits[parseInt(dig)]);
  
  return `${dayName}, ${dayNum} ${monthName} ${year}`;
}

export function getGregorianDate(date = new Date()) {
  return dayjs(date).format('dddd, D MMMM YYYY');
}

// Format a YYYY-MM-DD date string in Bangla (short version for trackers)
export function formatDateBangla(dateStr) {
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  const banglaDaysShort = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
  const banglaMonthsShort = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
  
  const d = dayjs(dateStr);
  const dayName = banglaDaysShort[d.day()];
  const dayNum = String(d.date()).replace(/[0-9]/g, dig => banglaDigits[parseInt(dig)]);
  const monthName = banglaMonthsShort[d.month()];
  const year = String(d.year()).replace(/[0-9]/g, dig => banglaDigits[parseInt(dig)]);
  
  return `${dayName}, ${dayNum} ${monthName} ${year}`;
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

// Qibla direction calculation
// Returns bearing in degrees from North (0-360)
export function getQiblaDirection(lat, lng) {
  const KAABA_LAT = 21.4225;
  const KAABA_LNG = 39.8262;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const toDeg = (rad) => (rad * 180) / Math.PI;

  const phiP = toRad(lat);
  const lambdaP = toRad(lng);
  const phiK = toRad(KAABA_LAT);
  const lambdaK = toRad(KAABA_LNG);

  const deltaLambda = lambdaK - lambdaP;

  const bearing = toDeg(
    Math.atan2(
      Math.sin(deltaLambda),
      Math.cos(phiP) * Math.tan(phiK) - Math.sin(phiP) * Math.cos(deltaLambda)
    )
  );

  return ((bearing % 360) + 360) % 360; // Normalize to 0-360
}
