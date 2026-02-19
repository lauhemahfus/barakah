import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Card from '../components/Card';
import ProgressRing from '../components/ProgressRing';
import { Colors, Spacing, BorderRadius, Shadows } from '../constants/theme';
import { ROZA_STATUS } from '../constants/data';
import { getRozaForDate, setRozaStatus, getRozaRange } from '../db/queries';
import {
  getToday,
  formatDate,
  formatDateBangla,
  addDays,
  subtractDays,
  getStartOfMonth,
} from '../utils/dateHelpers';
import { useApp } from '../context/AppContext';
import { t, toBanglaNum } from '../constants/i18n';

export default function RozaTracker() {
  const { language } = useApp();
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [currentStatus, setCurrentStatus] = useState('none');
  const [monthStats, setMonthStats] = useState({ fasting: 0, total: 0 });

  const loadData = useCallback(async () => {
    try {
      const roza = await getRozaForDate(selectedDate);
      setCurrentStatus(roza?.status || 'none');

      const startOfMonth = getStartOfMonth();
      const today = getToday();
      const monthData = await getRozaRange(startOfMonth, today);
      const fastingDays = monthData.filter((r) => r.status === 'fasting').length;

      const startDate = new Date(startOfMonth);
      const endDate = new Date(today);
      const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

      setMonthStats({ fasting: fastingDays, total: totalDays });
    } catch (e) {
      console.warn('Failed to load roza data:', e);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSetStatus = useCallback(
    async (status) => {
      // Double-tap same status => reset to 'none'
      const newStatus = status === currentStatus ? 'none' : status;
      await setRozaStatus(selectedDate, newStatus);
      const wasFasting = currentStatus === 'fasting';
      const isFasting = newStatus === 'fasting';
      setCurrentStatus(newStatus);
      if (isFasting && !wasFasting) {
        setMonthStats((prev) => ({ ...prev, fasting: prev.fasting + 1 }));
      } else if (!isFasting && wasFasting) {
        setMonthStats((prev) => ({ ...prev, fasting: Math.max(0, prev.fasting - 1) }));
      }
    },
    [selectedDate, currentStatus]
  );

  const goBack = () => setSelectedDate((d) => subtractDays(d, 1));
  const goForward = () => {
    const tomorrow = addDays(selectedDate, 1);
    if (tomorrow <= getToday()) {
      setSelectedDate(tomorrow);
    }
  };

  const progress = monthStats.total > 0 ? monthStats.fasting / monthStats.total : 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Date Navigator */}
      <View style={styles.dateNav}>
        <TouchableOpacity onPress={goBack} style={styles.navButton}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={Colors.textSecondary} />
        </TouchableOpacity>
        <View style={styles.dateCenter}>
          <Text style={styles.dateText}>
            {language === 'bn' ? formatDateBangla(selectedDate) : formatDate(selectedDate, 'ddd, D MMM YYYY')}
          </Text>
          {selectedDate === getToday() && (
            <Text style={styles.todayBadge}>{t('today', language)}</Text>
          )}
        </View>
        <TouchableOpacity
          onPress={goForward}
          style={styles.navButton}
          disabled={addDays(selectedDate, 1) > getToday()}
        >
          <MaterialCommunityIcons
            name="chevron-right"
            size={24}
            color={addDays(selectedDate, 1) > getToday() ? Colors.divider : Colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* Progress Ring */}
      <View style={styles.ringContainer}>
        <ProgressRing
          progress={progress}
          size={160}
          strokeWidth={12}
          color={Colors.primary}
        >
          <Text style={styles.ringCount}>{language === 'bn' ? toBanglaNum(monthStats.fasting) : monthStats.fasting}</Text>
          <Text style={styles.ringLabel}>{t('of', language)} {language === 'bn' ? toBanglaNum(monthStats.total) : monthStats.total} {t('daysStreak', language)}</Text>
        </ProgressRing>
      </View>

      {/* Current Status */}
      <Card style={styles.statusCard}>
        <Text style={styles.statusTitle}>{t('todayStatus', language)}</Text>
        <View style={styles.statusBadge}>
          <MaterialCommunityIcons
            name={ROZA_STATUS[currentStatus]?.icon || 'circle-outline'}
            size={22}
            color={ROZA_STATUS[currentStatus]?.color || Colors.textMuted}
          />
          <Text
            style={[
              styles.statusText,
              { color: ROZA_STATUS[currentStatus]?.color || Colors.textMuted },
            ]}
          >
            {currentStatus === 'fasting' ? t('fasting', language)
              : currentStatus === 'not_fasting' ? t('notFasting', language)
              : currentStatus === 'exempt' ? t('exemptIll', language)
              : t('notSet', language)}
          </Text>
        </View>
      </Card>

      {/* Status Options */}
      <Text style={styles.sectionTitle}>{t('markToday', language)}</Text>
      <View style={styles.optionsGrid}>
        {Object.entries(ROZA_STATUS)
          .filter(([key]) => key !== 'none')
          .map(([key, config]) => (
            <TouchableOpacity
              key={key}
              onPress={() => handleSetStatus(key)}
              activeOpacity={0.7}
              style={[
                styles.optionCard,
                currentStatus === key && styles.optionCardActive,
                currentStatus === key && { borderColor: config.color },
              ]}
            >
              <MaterialCommunityIcons
                name={config.icon}
                size={28}
                color={currentStatus === key ? config.color : Colors.textMuted}
              />
              <Text
                style={[
                  styles.optionLabel,
                  currentStatus === key && { color: config.color, fontWeight: '600' },
                ]}
              >
                {key === 'fasting' ? t('fasting', language)
                  : key === 'not_fasting' ? t('notFasting', language)
                  : key === 'exempt' ? t('exemptIll', language)
                  : config.label}
              </Text>
            </TouchableOpacity>
          ))}
      </View>

      <View style={styles.bottomPadding} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
  },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    ...Shadows.subtle,
  },
  navButton: {
    padding: Spacing.xs,
  },
  dateCenter: {
    alignItems: 'center',
  },
  dateText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  todayBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primary,
    marginTop: 2,
  },
  ringContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  ringCount: {
    fontSize: 36,
    fontWeight: '700',
    color: Colors.primary,
  },
  ringLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: -2,
  },
  statusCard: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  statusTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  optionCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    ...Shadows.subtle,
  },
  optionCardActive: {
    backgroundColor: Colors.surfaceRaised,
  },
  optionLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  bottomPadding: {
    height: 100,
  },
});
