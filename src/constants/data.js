export const DEFAULT_DHIKR = [
  {
    name: 'SubhanAllah',
    nameKey: 'dhikrSubhanAllah',
    arabic: 'سُبْحَانَ ٱللَّهِ',
    meaningKey: 'meaningSubhanAllah',
    goal: 33,
  },
  {
    name: 'Alhamdulillah',
    nameKey: 'dhikrAlhamdulillah',
    arabic: 'ٱلْحَمْدُ لِلَّهِ',
    meaningKey: 'meaningAlhamdulillah',
    goal: 33,
  },
  {
    name: 'Allahu Akbar',
    nameKey: 'dhikrAllahuAkbar',
    arabic: 'ٱللَّهُ أَكْبَرُ',
    meaningKey: 'meaningAllahuAkbar',
    goal: 33,
  },
  {
    name: 'La ilaha illallah',
    nameKey: 'dhikrLaIlaha',
    arabic: 'لَا إِلَٰهَ إِلَّا ٱللَّهُ',
    meaningKey: 'meaningLaIlaha',
    goal: 33,
  },
  {
    name: 'Astaghfirullah',
    nameKey: 'dhikrAstaghfirullah',
    arabic: 'أَسْتَغْفِرُ ٱللَّهَ',
    meaningKey: 'meaningAstaghfirullah',
    goal: 33,
  },
];

export const PRAYER_NAMES = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PRAYER_DISPLAY = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

// Rakaat breakdown per prayer
export const PRAYER_RAKAAT = {
  fajr: { sunnahBefore: 2, fardh: 2, sunnahAfter: 0, witr: 0 },
  dhuhr: { sunnahBefore: 4, fardh: 4, sunnahAfter: 2, witr: 0 },
  asr: { sunnahBefore: 4, fardh: 4, sunnahAfter: 0, witr: 0 },
  maghrib: { sunnahBefore: 0, fardh: 3, sunnahAfter: 2, witr: 0 },
  isha: { sunnahBefore: 4, fardh: 4, sunnahAfter: 2, witr: 3 },
};

export const ROZA_STATUS = {
  fasting: { label: 'Fasting', color: '#27AE60', icon: 'check-circle' },
  not_fasting: { label: 'Not Fasting', color: '#C0392B', icon: 'close-circle' },
  exempt: { label: 'Exempt / Ill', color: '#F39C12', icon: 'alert-circle' },
  none: { label: 'Not Set', color: '#A89070', icon: 'circle-outline' },
};
