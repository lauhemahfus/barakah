export const DEFAULT_DHIKR = [
  {
    name: 'SubhanAllah',
    arabic: 'سُبْحَانَ ٱللَّهِ',
    meaning: 'Glory be to Allah',
    goal: 33,
  },
  {
    name: 'Alhamdulillah',
    arabic: 'ٱلْحَمْدُ لِلَّهِ',
    meaning: 'All praise is due to Allah',
    goal: 33,
  },
  {
    name: 'Allahu Akbar',
    arabic: 'ٱللَّهُ أَكْبَرُ',
    meaning: 'Allah is the Greatest',
    goal: 33,
  },
  {
    name: 'La ilaha illallah',
    arabic: 'لَا إِلَٰهَ إِلَّا ٱللَّهُ',
    meaning: 'There is no god but Allah',
    goal: 33,
  },
  {
    name: 'Astaghfirullah',
    arabic: 'أَسْتَغْفِرُ ٱللَّهَ',
    meaning: 'I seek forgiveness from Allah',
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
