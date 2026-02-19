import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { usePrayerTimes, useCountdown } from '../hooks/usePrayerTimes';
import Card from '../components/Card';
import ProgressRing from '../components/ProgressRing';
import { Colors, Spacing, BorderRadius } from '../constants/theme';
import {
  getToday,
  getHijriDate,
  getGregorianDate,
  formatTimeFromDate,
  formatCountdown,
} from '../utils/dateHelpers';
import { getSalahForDate, getDhikrForDate, getQuranForDate } from '../db/queries';

export default function HomeScreen() {
  const { prayerTimes, location, refreshPrayerTimes, fetchLocation } = useApp();
  const { currentPrayer, nextPrayer, prayerTimesList } = usePrayerTimes();
  const countdown = useCountdown(nextPrayer?.time);
  const isFocused = useIsFocused();

  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState({
    salahCount: 0,
    dhikrTotal: 0,
    quranEntries: 0,
  });

  const loadSummary = useCallback(async () => {
    const today = getToday();
    try {
      const salah = await getSalahForDate(today);
      const fardCount = salah.filter((s) => s.fard === 1).length;

      const dhikr = await getDhikrForDate(today);
      const totalDhikr = dhikr.reduce((sum, d) => sum + d.count, 0);

      const quran = await getQuranForDate(today);

      setSummary({
        salahCount: fardCount,
        dhikrTotal: totalDhikr,
        quranEntries: quran.length,
      });
    } catch (e) {
      console.warn('Failed to load summary:', e);
    }
  }, []);

  // Auto-reload summary when screen comes into focus
  useEffect(() => {
    if (isFocused) {
      loadSummary();
    }
  }, [isFocused, loadSummary]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchLocation();
    refreshPrayerTimes();
    await loadSummary();
    setRefreshing(false);
  }, []);

  const sunrise = prayerTimes?.sunrise;
  const sunset = prayerTimes?.maghrib;

  const salahProgress = summary.salahCount / 5;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      {/* Greeting */}
      <View style={styles.greetingSection}>
        <Text style={styles.salam}>Assalamu Alaikum</Text>
        <Text style={styles.hijriDate}>{getHijriDate()}</Text>
        <Text style={styles.gregorianDate}>{getGregorianDate()}</Text>
      </View>

      {/* Next Prayer Card */}
      <Card style={styles.prayerCard}>
        <View style={styles.prayerCardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.prayerLabel}>
              {currentPrayer ? `Current: ${currentPrayer.label}` : 'Prayer Times'}
            </Text>
            <Text style={styles.nextPrayerName}>
              {nextPrayer ? `Next: ${nextPrayer.label}` : ''}
            </Text>
            {nextPrayer?.time && (
              <Text style={styles.nextPrayerTimeText}>
                at {formatTimeFromDate(nextPrayer.time)}
              </Text>
            )}
          </View>
          <View style={styles.countdownContainer}>
            <MaterialCommunityIcons name="clock-outline" size={16} color={Colors.accent} />
            <Text style={styles.countdown}>
              {nextPrayer?.time
                ? formatCountdown(countdown.hours, countdown.minutes, countdown.seconds)
                : '--:--:--'}
            </Text>
          </View>
        </View>
      </Card>

      {/* Widget Cards Row - Fard, Dhikr, Quran */}
      <View style={styles.widgetRow}>
        <Card style={styles.widgetCard}>
          <View style={styles.widgetInner}>
            <ProgressRing
              progress={salahProgress}
              size={40}
              strokeWidth={4}
              color={Colors.primary}
            >
              <Text style={styles.widgetRingText}>{summary.salahCount}</Text>
            </ProgressRing>
            <View style={styles.widgetInfo}>
              <Text style={styles.widgetLabel}>Fard</Text>
              <Text style={styles.widgetValue}>{summary.salahCount}/5</Text>
            </View>
          </View>
        </Card>
        <Card style={styles.widgetCard}>
          <View style={styles.widgetInner}>
            <View style={[styles.widgetIconCircle, { backgroundColor: Colors.secondary + '15' }]}>
              <MaterialCommunityIcons name="counter" size={18} color={Colors.secondary} />
            </View>
            <View style={styles.widgetInfo}>
              <Text style={styles.widgetLabel}>Dhikr</Text>
              <Text style={styles.widgetValue}>{summary.dhikrTotal}</Text>
            </View>
          </View>
        </Card>
        <Card style={styles.widgetCard}>
          <View style={styles.widgetInner}>
            <View style={[styles.widgetIconCircle, { backgroundColor: Colors.accent + '15' }]}>
              <MaterialCommunityIcons name="book-open-variant" size={18} color={Colors.accent} />
            </View>
            <View style={styles.widgetInfo}>
              <Text style={styles.widgetLabel}>Quran</Text>
              <Text style={styles.widgetValue}>{summary.quranEntries}</Text>
            </View>
          </View>
        </Card>
      </View>

      {/* Prayer Times - Single Line List */}
      <Text style={styles.sectionTitle}>Prayer Times</Text>
      <Card style={styles.prayerListCard}>
        {prayerTimesList
          .filter((p) => p.key !== 'sunrise')
          .map((prayer, index, arr) => {
            const isActive = currentPrayer?.key === prayer.key;
            return (
              <View key={prayer.key}>
                <View style={[styles.prayerRow, isActive && styles.prayerRowActive]}>
                  <View style={styles.prayerRowLeft}>
                    <MaterialCommunityIcons
                      name={getPrayerIcon(prayer.key)}
                      size={18}
                      color={isActive ? Colors.primary : Colors.textMuted}
                    />
                    <Text style={[styles.prayerRowName, isActive && styles.prayerRowNameActive]}>
                      {prayer.label}
                    </Text>
                  </View>
                  <Text style={[styles.prayerRowTime, isActive && styles.prayerRowTimeActive]}>
                    {formatTimeFromDate(prayer.time)}
                  </Text>
                </View>
                {index < arr.length - 1 && <View style={styles.prayerDivider} />}
              </View>
            );
          })}
      </Card>

      {/* Sun Info */}
      <View style={styles.sunRow}>
        <Card style={styles.sunCard}>
          <MaterialCommunityIcons name="weather-sunset-up" size={24} color={Colors.accent} />
          <Text style={styles.sunLabel}>Sunrise</Text>
          <Text style={styles.sunTime}>{formatTimeFromDate(sunrise)}</Text>
        </Card>
        <Card style={styles.sunCard}>
          <MaterialCommunityIcons name="weather-sunset-down" size={24} color={Colors.accent} />
          <Text style={styles.sunLabel}>Sunset</Text>
          <Text style={styles.sunTime}>{formatTimeFromDate(sunset)}</Text>
        </Card>
      </View>

      {/* Location Info */}
      <View style={styles.locationRow}>
        <MaterialCommunityIcons name="map-marker-outline" size={14} color={Colors.textMuted} />
        <Text style={styles.locationText}>{location?.name || 'Unknown location'}</Text>
      </View>

      <View style={styles.bottomPadding} />
    </ScrollView>
  );
}

function getPrayerIcon(key) {
  switch (key) {
    case 'fajr': return 'weather-night';
    case 'sunrise': return 'weather-sunset-up';
    case 'dhuhr': return 'weather-sunny';
    case 'asr': return 'weather-partly-cloudy';
    case 'maghrib': return 'weather-sunset-down';
    case 'isha': return 'moon-waning-crescent';
    default: return 'clock-outline';
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingTop: Spacing.xxl,
  },
  greetingSection: {
    marginBottom: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  salam: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: Spacing.xs,
  },
  hijriDate: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.primary,
    marginBottom: 2,
  },
  gregorianDate: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  prayerCard: {
    backgroundColor: Colors.primary,
    marginBottom: Spacing.md,
  },
  prayerCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  prayerLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.75)',
  },
  nextPrayerName: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.white,
    marginTop: 2,
  },
  nextPrayerTimeText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.full,
  },
  countdown: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.white,
    marginLeft: Spacing.xs,
    fontVariant: ['tabular-nums'],
  },

  // Widget Cards
  widgetRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  widgetCard: {
    flex: 1,
    marginBottom: 0,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  widgetInner: {
    alignItems: 'center',
  },
  widgetIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  widgetRingText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  widgetInfo: {
    marginTop: Spacing.xs,
    alignItems: 'center',
  },
  widgetLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  widgetValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 1,
  },

  // Section title
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },

  // Prayer List
  prayerListCard: {
    marginBottom: Spacing.lg,
    paddingVertical: Spacing.xs,
  },
  prayerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  prayerRowActive: {
    backgroundColor: Colors.primary + '10',
  },
  prayerRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  prayerRowName: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
    marginLeft: Spacing.sm,
  },
  prayerRowNameActive: {
    fontWeight: '700',
    color: Colors.primary,
  },
  prayerRowTime: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  prayerRowTimeActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  prayerDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginHorizontal: Spacing.sm,
  },

  // Sun Info
  sunRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  sunCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    marginBottom: 0,
  },
  sunLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  sunTime: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginTop: 2,
  },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.md,
  },
  locationText: {
    fontSize: 12,
    color: Colors.textMuted,
    marginLeft: 4,
  },
  bottomPadding: {
    height: 100,
  },
});
