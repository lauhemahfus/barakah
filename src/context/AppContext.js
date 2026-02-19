import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as Location from 'expo-location';
import { PrayerTimes, Coordinates, CalculationMethod, Madhab } from 'adhan';
import { getAllSettings, setSetting } from '../db/queries';
import { DEFAULT_SETTINGS } from '../constants/prayerMethods';
import { getDatabase } from '../db/database';
import { requestNotificationPermissions, schedulePrayerNotifications } from '../utils/notifications';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [isReady, setIsReady] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [location, setLocation] = useState({
    latitude: parseFloat(DEFAULT_SETTINGS.latitude),
    longitude: parseFloat(DEFAULT_SETTINGS.longitude),
    name: DEFAULT_SETTINGS.locationName,
  });
  const [prayerTimes, setPrayerTimes] = useState(null);

  const loadSettings = useCallback(async () => {
    try {
      await getDatabase();
      const stored = await getAllSettings();
      const merged = { ...DEFAULT_SETTINGS, ...stored };
      setSettings(merged);

      if (stored.latitude && stored.longitude) {
        setLocation({
          latitude: parseFloat(stored.latitude),
          longitude: parseFloat(stored.longitude),
          name: stored.locationName || DEFAULT_SETTINGS.locationName,
        });
      }
    } catch (e) {
      console.warn('Failed to load settings:', e);
    }
  }, []);

  const updateSetting = useCallback(async (key, value) => {
    await setSetting(key, value);
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const fetchLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Location permission denied');
        return false;
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = loc.coords.latitude;
      const lng = loc.coords.longitude;

      let name = `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
      try {
        const [geo] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (geo) {
          name = [geo.city, geo.region, geo.country].filter(Boolean).join(', ');
        }
      } catch (e) {
        // Geocoding failed, use coords
      }

      setLocation({ latitude: lat, longitude: lng, name });
      await setSetting('latitude', String(lat));
      await setSetting('longitude', String(lng));
      await setSetting('locationName', name);
      setSettings((prev) => ({
        ...prev,
        latitude: String(lat),
        longitude: String(lng),
        locationName: name,
      }));

      return true;
    } catch (e) {
      console.warn('Location fetch error:', e);
      return false;
    }
  }, []);

  const calculatePrayerTimes = useCallback((date = new Date()) => {
    try {
      const coords = new Coordinates(location.latitude, location.longitude);
      const method = settings.calculationMethod || 'Karachi';

      let params;
      switch (method) {
        case 'MuslimWorldLeague':
          params = CalculationMethod.MuslimWorldLeague();
          break;
        case 'Egyptian':
          params = CalculationMethod.Egyptian();
          break;
        case 'UmmAlQura':
          params = CalculationMethod.UmmAlQura();
          break;
        case 'NorthAmerica':
          params = CalculationMethod.NorthAmerica();
          break;
        case 'Tehran':
          params = CalculationMethod.Tehran();
          break;
        case 'Kuwait':
          params = CalculationMethod.Kuwait();
          break;
        case 'Qatar':
          params = CalculationMethod.Qatar();
          break;
        case 'Singapore':
          params = CalculationMethod.Singapore();
          break;
        case 'Karachi':
        default:
          params = CalculationMethod.Karachi();
          break;
      }

      params.madhab = settings.madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;

      const times = new PrayerTimes(coords, date, params);
      return times;
    } catch (e) {
      console.warn('Prayer times calculation error:', e);
      return null;
    }
  }, [location, settings.calculationMethod, settings.madhab]);

  useEffect(() => {
    calculateAndSet();
  }, [location, settings.calculationMethod, settings.madhab]);

  const calculateAndSet = useCallback(() => {
    const times = calculatePrayerTimes(new Date());
    setPrayerTimes(times);
  }, [calculatePrayerTimes]);

  // Schedule notifications separately so it doesn't cause prayer time recalculations
  useEffect(() => {
    if (prayerTimes && settings.notificationsEnabled === 'true') {
      const enableAdhan = settings.notifyAtPrayerTime !== 'false';
      const enableReminder = settings.notifyIfMissed !== 'false';
      const reminderMin = parseInt(settings.reminderMinutes) || 30;
      schedulePrayerNotifications(prayerTimes, enableAdhan, enableReminder, reminderMin).catch(console.warn);
    }
  }, [prayerTimes, settings.notificationsEnabled, settings.notifyAtPrayerTime, settings.notifyIfMissed, settings.reminderMinutes]);

  useEffect(() => {
    async function init() {
      await loadSettings();
      setIsReady(true);
    }
    init();
  }, []);

  useEffect(() => {
    if (isReady) {
      calculateAndSet();
    }
  }, [isReady]);

  const value = {
    isReady,
    settings,
    updateSetting,
    location,
    fetchLocation,
    prayerTimes,
    calculatePrayerTimes,
    refreshPrayerTimes: calculateAndSet,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
