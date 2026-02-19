export const CALCULATION_METHODS = [
  { key: 'Karachi', labelKey: 'methodKarachi', descKey: 'methodKarachiDesc' },
  { key: 'MuslimWorldLeague', labelKey: 'methodMWL', descKey: 'methodMWLDesc' },
  { key: 'Egyptian', labelKey: 'methodEgyptian', descKey: 'methodEgyptianDesc' },
  { key: 'UmmAlQura', labelKey: 'methodUmmAlQura', descKey: 'methodUmmAlQuraDesc' },
  { key: 'NorthAmerica', labelKey: 'methodISNA', descKey: 'methodISNADesc' },
  { key: 'Tehran', labelKey: 'methodTehran', descKey: 'methodTehranDesc' },
  { key: 'Kuwait', labelKey: 'methodKuwait', descKey: 'methodKuwaitDesc' },
  { key: 'Qatar', labelKey: 'methodQatar', descKey: 'methodQatarDesc' },
  { key: 'Singapore', labelKey: 'methodSingapore', descKey: 'methodSingaporeDesc' },
];

export const MADHAB_OPTIONS = [
  { key: 'Hanafi', labelKey: 'madhabHanafi', descKey: 'madhabHanafiDesc' },
  { key: 'Shafi', labelKey: 'madhabShafi', descKey: 'madhabShafiDesc' },
];

export const DEFAULT_SETTINGS = {
  calculationMethod: 'Karachi',
  madhab: 'Hanafi',
  latitude: '23.8103',
  longitude: '90.4125',
  locationName: 'Dhaka, Bangladesh',
};
