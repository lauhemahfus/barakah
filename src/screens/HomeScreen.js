import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { usePrayerTimes, useCountdown } from '../hooks/usePrayerTimes';
import Card from '../components/Card';
import { Colors, Spacing, BorderRadius } from '../constants/theme';
import {
  getHijriDate,
  getHijriDateBangla,
  getGregorianDate,
  getGregorianDateBangla,
  formatTimeFromDate,
  formatCountdown,
} from '../utils/dateHelpers';
import { t, getPrayerName, getDuaOfTheDay } from '../constants/i18n';

export default function HomeScreen() {
  const { prayerTimes, location, refreshPrayerTimes, fetchLocation, language } = useApp();
  const { currentPrayer, nextPrayer, prayerTimesList } = usePrayerTimes();
  const countdown = useCountdown(nextPrayer?.time);

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchLocation();
    refreshPrayerTimes();
    setRefreshing(false);
  }, []);

  const sunrise = prayerTimes?.sunrise;
  const sunset = prayerTimes?.maghrib;

  const lang = language || 'en';
  const dua = getDuaOfTheDay();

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
        <Text style={styles.salam}>{t('assalamuAlaikum', lang)}</Text>
        <Text style={styles.hijriDate}>
          {lang === 'bn' ? getHijriDateBangla() : getHijriDate()}
        </Text>
        <Text style={styles.gregorianDate}>
          {lang === 'bn' ? getGregorianDateBangla() : getGregorianDate()}
        </Text>
      </View>

      {/* Next Prayer Card */}
      <Card style={styles.prayerCard}>
        <View style={styles.prayerCardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.prayerLabel}>
              {currentPrayer ? `${t('current', lang)}: ${getPrayerName(currentPrayer.key, lang)}` : t('prayerTimes', lang)}
            </Text>
            <Text style={styles.nextPrayerName}>
              {nextPrayer ? `${t('next', lang)}: ${nextPrayer.label === 'Fajr (Tomorrow)' ? t('fajrTomorrow', lang) : getPrayerName(nextPrayer.key, lang)}` : ''}
            </Text>
            {nextPrayer?.time && (
              <Text style={styles.nextPrayerTimeText}>
                {t('at', lang)} {formatTimeFromDate(nextPrayer.time)}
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

      {/* Dua of the Day */}
      <Text style={styles.sectionTitle}>{t('duaOfTheDay', lang)}</Text>
      <Card style={styles.duaCard}>
        <Text style={styles.duaArabic}>{dua.arabic}</Text>
        <Text style={styles.duaPronunciation}>
          {lang === 'bn' ? dua.pronunciation_bn : dua.pronunciation_en}
        </Text>
        <Text style={styles.duaTranslation}>{lang === 'bn' ? dua.bn : dua.en}</Text>
        <Text style={styles.duaRef}>{dua.ref}</Text>
      </Card>

      {/* Prayer Times - Single Line List */}
      <Text style={styles.sectionTitle}>{t('prayerTimes', lang)}</Text>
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
                      {getPrayerName(prayer.key, lang)}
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
          <Text style={styles.sunLabel}>{t('sunrise', lang)}</Text>
          <Text style={styles.sunTime}>{formatTimeFromDate(sunrise)}</Text>
        </Card>
        <Card style={styles.sunCard}>
          <MaterialCommunityIcons name="weather-sunset-down" size={24} color={Colors.accent} />
          <Text style={styles.sunLabel}>{t('sunset', lang)}</Text>
          <Text style={styles.sunTime}>{formatTimeFromDate(sunset)}</Text>
        </Card>
      </View>

      {/* Location Info */}
      <View style={styles.locationRow}>
        <MaterialCommunityIcons name="map-marker-outline" size={14} color={Colors.textMuted} />
        <Text style={styles.locationText}>{location?.name || t('unknownLocation', lang)}</Text>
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

  // Section title
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },

  // Dua of the Day
  duaCard: {
    marginBottom: Spacing.lg,
    backgroundColor: Colors.primary + '08',
    borderWidth: 1,
    borderColor: Colors.primary + '20',
  },
  duaArabic: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.primary,
    textAlign: 'center',
    lineHeight: 34,
    marginBottom: Spacing.sm,
  },
  duaPronunciation: {
    fontSize: 13,
    color: Colors.textPrimary,
    textAlign: 'center',
    lineHeight: 20,
    fontStyle: 'italic',
    marginBottom: Spacing.sm,
    opacity: 0.8,
  },
  duaTranslation: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    fontStyle: 'italic',
    marginBottom: Spacing.sm,
  },
  duaRef: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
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
