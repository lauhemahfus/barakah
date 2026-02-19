import { Platform } from 'react-native';
import Constants from 'expo-constants';

let Notifications = null;

// Skip loading expo-notifications entirely in Expo Go (unsupported since SDK 53)
const isExpoGo = Constants.executionEnvironment === 'storeClient';

if (!isExpoGo) {
  try {
    Notifications = require('expo-notifications');
  } catch (e) {
    // Module not available
  }
}

// Configure notification handler - wrapped in try/catch for Expo Go compatibility
try {
  if (Notifications) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }
} catch (e) {
  // Notifications not supported (Expo Go)
}

export async function requestNotificationPermissions() {
  if (!Notifications) return false;
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return false;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('prayer-times', {
        name: 'Prayer Times',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        sound: 'default',
      });

      await Notifications.setNotificationChannelAsync('prayer-reminders', {
        name: 'Prayer Reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: 'default',
      });
    }

    return true;
  } catch (e) {
    console.warn('Notifications not supported:', e.message);
    return false;
  }
}

/**
 * Schedule notifications for all prayer times
 * @param {Object} prayerTimes - The adhan PrayerTimes object
 * @param {boolean} enableAdhan - Whether to notify at prayer time
 * @param {boolean} enableReminder - Whether to remind if prayer not logged
 * @param {number} reminderMinutes - Minutes after prayer to send reminder
 */
export async function schedulePrayerNotifications(prayerTimes, enableAdhan = true, enableReminder = true, reminderMinutes = 30) {
  if (!Notifications) return;
  try {
    // Cancel all existing prayer notifications first
    await cancelAllPrayerNotifications();

    if (!prayerTimes) return;

    const prayers = [
      { key: 'fajr', label: 'Fajr', time: prayerTimes.fajr },
      { key: 'dhuhr', label: 'Dhuhr', time: prayerTimes.dhuhr },
      { key: 'asr', label: 'Asr', time: prayerTimes.asr },
      { key: 'maghrib', label: 'Maghrib', time: prayerTimes.maghrib },
      { key: 'isha', label: 'Isha', time: prayerTimes.isha },
    ];

    const now = new Date();

    for (const prayer of prayers) {
      if (!prayer.time || prayer.time <= now) continue;

      if (enableAdhan) {
        const trigger = new Date(prayer.time);
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `${prayer.label} Time`,
            body: `It's time for ${prayer.label} prayer. May Allah accept your prayers.`,
            data: { type: 'prayer_time', prayer: prayer.key },
            ...(Platform.OS === 'android' ? { channelId: 'prayer-times' } : {}),
          },
          trigger: { date: trigger },
        });
      }

      if (enableReminder) {
        const reminderTime = new Date(prayer.time.getTime() + reminderMinutes * 60 * 1000);
        if (reminderTime > now) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `${prayer.label} Reminder`,
              body: `Have you prayed ${prayer.label}? Don't forget to log your prayer.`,
              data: { type: 'prayer_reminder', prayer: prayer.key },
              ...(Platform.OS === 'android' ? { channelId: 'prayer-reminders' } : {}),
            },
            trigger: { date: reminderTime },
          });
        }
      }
    }
  } catch (e) {
    // Silently fail in Expo Go or when notifications not supported
    console.warn('Could not schedule notifications:', e.message);
  }
}

export async function cancelAllPrayerNotifications() {
  if (!Notifications) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (e) {
    // Silently fail
  }
}

export async function getScheduledNotifications() {
  if (!Notifications) return [];
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (e) {
    return [];
  }
}
