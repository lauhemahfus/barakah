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
import { Colors, Spacing, BorderRadius, Shadows } from '../constants/theme';
import { PRAYER_NAMES, PRAYER_DISPLAY, PRAYER_RAKAAT } from '../constants/data';
import {
  getSalahForDate,
  toggleSalah,
  getExtraPrayersForDate,
  toggleExtraPrayer,
} from '../db/queries';
import { getToday, formatDate, addDays, subtractDays } from '../utils/dateHelpers';

// Map DB field names to display labels and colors
const RAKAAT_CONFIG = {
  sunnah_before: { label: 'Sunnah', color: Colors.accent, dataKey: 'sunnahBefore' },
  fard: { label: 'Fard', color: Colors.primary, dataKey: 'fardh' },
  sunnah_after: { label: 'Sunnah', color: Colors.accent, dataKey: 'sunnahAfter' },
  witr: { label: 'Witr', color: Colors.secondary, dataKey: 'witr' },
};

export default function SalahTracker() {
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [salahData, setSalahData] = useState({});
  const [extraData, setExtraData] = useState({ tarawih: 0, tahajjud: 0 });

  const loadData = useCallback(async () => {
    try {
      const salah = await getSalahForDate(selectedDate);
      const mapped = {};
      salah.forEach((s) => {
        mapped[s.prayer] = {
          fard: s.fard,
          sunnah: s.sunnah,
          sunnah_before: s.sunnah_before || 0,
          sunnah_after: s.sunnah_after || 0,
          witr: s.witr || 0,
        };
      });
      setSalahData(mapped);

      const extra = await getExtraPrayersForDate(selectedDate);
      setExtraData({
        tarawih: extra?.tarawih || 0,
        tahajjud: extra?.tahajjud || 0,
      });
    } catch (e) {
      console.warn('Failed to load salah data:', e);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggle = useCallback(
    async (prayer, field) => {
      const newValue = await toggleSalah(selectedDate, prayer, field);
      setSalahData((prev) => ({
        ...prev,
        [prayer]: {
          ...(prev[prayer] || { fard: 0, sunnah: 0, sunnah_before: 0, sunnah_after: 0, witr: 0 }),
          [field]: newValue,
        },
      }));
    },
    [selectedDate]
  );

  const handleToggleExtra = useCallback(
    async (field) => {
      const newValue = await toggleExtraPrayer(selectedDate, field);
      setExtraData((prev) => ({ ...prev, [field]: newValue }));
    },
    [selectedDate]
  );

  const goBack = () => setSelectedDate((d) => subtractDays(d, 1));
  const goForward = () => {
    const tomorrow = addDays(selectedDate, 1);
    if (tomorrow <= getToday()) {
      setSelectedDate(tomorrow);
    }
  };

  const fardCount = PRAYER_NAMES.filter(
    (p) => salahData[p]?.fard === 1
  ).length;

  // Get applicable rakaat fields for a prayer
  const getRakaatFields = (prayer) => {
    const rakaat = PRAYER_RAKAAT[prayer];
    const fields = [];
    if (rakaat.sunnahBefore > 0) fields.push({ field: 'sunnah_before', count: rakaat.sunnahBefore });
    fields.push({ field: 'fard', count: rakaat.fardh });
    if (rakaat.sunnahAfter > 0) fields.push({ field: 'sunnah_after', count: rakaat.sunnahAfter });
    if (rakaat.witr > 0) fields.push({ field: 'witr', count: rakaat.witr });
    return fields;
  };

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
          <Text style={styles.dateText}>{formatDate(selectedDate, 'ddd, D MMM YYYY')}</Text>
          {selectedDate === getToday() && (
            <Text style={styles.todayBadge}>Today</Text>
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

      {/* Progress Summary */}
      <View style={styles.progressRow}>
        <Text style={styles.progressText}>
          <Text style={styles.progressHighlight}>{fardCount}</Text>/5 Fard completed
        </Text>
      </View>

      {/* Prayer Cards */}
      {PRAYER_NAMES.map((prayer) => {
        const data = salahData[prayer] || { fard: 0, sunnah: 0, sunnah_before: 0, sunnah_after: 0, witr: 0 };
        const rakaatFields = getRakaatFields(prayer);
        const allDone = rakaatFields.every((r) => data[r.field] === 1);

        return (
          <Card key={prayer} style={styles.prayerCard}>
            <View style={styles.prayerHeader}>
              <View style={styles.prayerNameRow}>
                <MaterialCommunityIcons
                  name="mosque"
                  size={18}
                  color={allDone ? Colors.success : data.fard ? Colors.primary : Colors.textMuted}
                />
                <Text style={[styles.prayerName, allDone && styles.prayerNameDone]}>
                  {PRAYER_DISPLAY[prayer]}
                </Text>
              </View>
              {allDone && (
                <View style={styles.doneBadge}>
                  <MaterialCommunityIcons name="check-circle" size={14} color={Colors.success} />
                  <Text style={styles.doneText}>Complete</Text>
                </View>
              )}
            </View>
            <View style={styles.rakaatGrid}>
              {rakaatFields.map((r) => {
                const config = RAKAAT_CONFIG[r.field];
                const isActive = data[r.field] === 1;
                return (
                  <TouchableOpacity
                    key={r.field}
                    onPress={() => handleToggle(prayer, r.field)}
                    activeOpacity={0.7}
                    style={[
                      styles.rakaatToggle,
                      isActive && { backgroundColor: config.color + '15', borderColor: config.color },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={isActive ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
                      size={18}
                      color={isActive ? config.color : Colors.textMuted}
                    />
                    <View style={styles.rakaatToggleInfo}>
                      <Text style={[styles.rakaatToggleLabel, isActive && { color: config.color }]}>
                        {r.count} {config.label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>
        );
      })}

      {/* Extra Prayers */}
      <Text style={styles.sectionTitle}>Extra Prayers</Text>
      <Card style={styles.extraCard}>
        <TouchableOpacity
          onPress={() => handleToggleExtra('tarawih')}
          activeOpacity={0.7}
          style={styles.extraRow}
        >
          <View style={styles.extraInfo}>
            <MaterialCommunityIcons
              name={extraData.tarawih ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
              size={20}
              color={extraData.tarawih ? Colors.accent : Colors.textMuted}
            />
            <Text style={[styles.extraName, extraData.tarawih && { color: Colors.accent }]}>
              Tarawih
            </Text>
          </View>
        </TouchableOpacity>
        <View style={styles.divider} />
        <TouchableOpacity
          onPress={() => handleToggleExtra('tahajjud')}
          activeOpacity={0.7}
          style={styles.extraRow}
        >
          <View style={styles.extraInfo}>
            <MaterialCommunityIcons
              name={extraData.tahajjud ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
              size={20}
              color={extraData.tahajjud ? Colors.accent : Colors.textMuted}
            />
            <Text style={[styles.extraName, extraData.tahajjud && { color: Colors.accent }]}>
              Tahajjud
            </Text>
          </View>
        </TouchableOpacity>
      </Card>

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
    marginBottom: Spacing.lg,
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
  progressRow: {
    marginBottom: Spacing.lg,
    alignItems: 'center',
  },
  progressText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  progressHighlight: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
  },
  prayerCard: {
    marginBottom: Spacing.md,
  },
  prayerHeader: {
    marginBottom: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  prayerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  prayerName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginLeft: Spacing.sm,
  },
  prayerNameDone: {
    color: Colors.success,
  },
  doneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.success + '15',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  doneText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.success,
    marginLeft: 3,
  },
  rakaatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  rakaatToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.divider,
    backgroundColor: Colors.surface,
  },
  rakaatToggleInfo: {
    marginLeft: Spacing.xs,
  },
  rakaatToggleLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  extraCard: {},
  extraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
  },
  extraInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  extraName: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
    marginLeft: Spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: Spacing.sm,
  },
  bottomPadding: {
    height: 100,
  },
});
