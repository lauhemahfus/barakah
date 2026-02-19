export const CALCULATION_METHODS = [
  { key: 'Karachi', label: 'University of Islamic Sciences, Karachi', description: 'Used in Pakistan, Bangladesh, India' },
  { key: 'MuslimWorldLeague', label: 'Muslim World League', description: 'Used in Europe, Far East' },
  { key: 'Egyptian', label: 'Egyptian General Authority', description: 'Used in Africa, Syria, Lebanon' },
  { key: 'UmmAlQura', label: 'Umm Al-Qura University, Makkah', description: 'Used in Arabian Peninsula' },
  { key: 'NorthAmerica', label: 'Islamic Society of North America', description: 'Used in USA, Canada' },
  { key: 'Tehran', label: 'Institute of Geophysics, Tehran', description: 'Used in Iran' },
  { key: 'Kuwait', label: 'Kuwait', description: 'Used in Kuwait' },
  { key: 'Qatar', label: 'Qatar', description: 'Used in Qatar' },
  { key: 'Singapore', label: 'Singapore', description: 'Used in Singapore' },
];

export const MADHAB_OPTIONS = [
  { key: 'Hanafi', label: 'Hanafi', description: 'Later Asr time' },
  { key: 'Shafi', label: 'Shafi / Hanbali / Maliki', description: 'Earlier Asr time' },
];

export const DEFAULT_SETTINGS = {
  calculationMethod: 'Karachi',
  madhab: 'Hanafi',
  latitude: '23.8103',
  longitude: '90.4125',
  locationName: 'Dhaka, Bangladesh',
};
