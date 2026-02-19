import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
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
  updateExtraPrayerRakats,
} from '../db/queries';
import { getToday, formatDate, formatDateBangla, addDays, subtractDays } from '../utils/dateHelpers';
import { useApp } from '../context/AppContext';
import { t, getPrayerName, toBanglaNum } from '../constants/i18n';

// Map DB field names to display labels and colors
const RAKAAT_CONFIG = {
  sunnah_before: { labelKey: 'sunnah', color: Colors.accent },
  fard: { labelKey: 'fard', color: Colors.primary },
  sunnah_after: { labelKey: 'sunnah', color: Colors.accent },
  witr: { labelKey: 'witr', color: Colors.secondary },
};

export default function SalahTracker() {
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [salahData, setSalahData] = useState({});
  const [extraData, setExtraData] = useState({ tarawih: 0, tahajjud: 0, nafl: 0, tarawih_rakats: 0, tahajjud_rakats: 0, nafl_rakats: 0 });
  const { language } = useApp();
  const lang = language || 'en';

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
        nafl: extra?.nafl || 0,
        tarawih_rakats: extra?.tarawih_rakats || 0,
        tahajjud_rakats: extra?.tahajjud_rakats || 0,
        nafl_rakats: extra?.nafl_rakats || 0,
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

  const handleRakatsChange = useCallback(
    async (field, value) => {
      const rakats = Math.max(0, Math.min(99, parseInt(value) || 0));
      await updateExtraPrayerRakats(selectedDate, field, rakats);
      setExtraData((prev) => ({ ...prev, [field]: rakats }));
    },
    [selectedDate]
  );

  const handleRakatsIncrement = useCallback(
    async (field, delta) => {
      const currentVal = extraData[field] || 0;
      const newVal = Math.max(0, Math.min(99, currentVal + delta));
      await updateExtraPrayerRakats(selectedDate, field, newVal);
      setExtraData((prev) => ({ ...prev, [field]: newVal }));
    },
    [selectedDate, extraData]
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
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Date Navigator */}
      <View style={styles.dateNav}>
        <TouchableOpacity onPress={goBack} style={styles.navButton}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={Colors.textSecondary} />
        </TouchableOpacity>
        <View style={styles.dateCenter}>
          <Text style={styles.dateText}>
            {lang === 'bn' ? formatDateBangla(selectedDate) : formatDate(selectedDate, 'ddd, D MMM YYYY')}
          </Text>
          {selectedDate === getToday() && (
            <Text style={styles.todayBadge}>{t('today', lang)}</Text>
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
          <Text style={styles.progressHighlight}>{lang === 'bn' ? toBanglaNum(fardCount) : fardCount}</Text>/{lang === 'bn' ? toBanglaNum(5) : 5} {t('fardCompleted', lang)}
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
                  {getPrayerName(prayer, lang)}
                </Text>
              </View>
              {allDone && (
                <View style={styles.doneBadge}>
                  <MaterialCommunityIcons name="check-circle" size={14} color={Colors.success} />
                  <Text style={styles.doneText}>{t('complete', lang)}</Text>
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
                        {r.count} {t(config.labelKey, lang)}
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
      <Text style={styles.sectionTitle}>{t('extraPrayers', lang)}</Text>
      <Card style={styles.extraCard}>
        {/* Tarawih */}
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
              {t('tarawih', lang)}
            </Text>
          </View>
        </TouchableOpacity>
        {extraData.tarawih === 1 && (
          <View style={styles.rakatInputRow}>
            <Text style={styles.rakatInputLabel}>{t('rakats', lang)}:</Text>
            <View style={styles.rakatStepperRow}>
              <TouchableOpacity
                onPress={() => handleRakatsIncrement('tarawih_rakats', -1)}
                style={[styles.rakatStepperBtn, extraData.tarawih_rakats <= 0 && styles.rakatStepperBtnDisabled]}
                disabled={extraData.tarawih_rakats <= 0}
                activeOpacity={0.6}
              >
                <MaterialCommunityIcons name="minus" size={18} color={extraData.tarawih_rakats <= 0 ? Colors.divider : Colors.accent} />
              </TouchableOpacity>
              <Text style={styles.rakatStepperValue}>
                {lang === 'bn' ? toBanglaNum(extraData.tarawih_rakats || 0) : (extraData.tarawih_rakats || 0)}
              </Text>
              <TouchableOpacity
                onPress={() => handleRakatsIncrement('tarawih_rakats', 1)}
                style={styles.rakatStepperBtn}
                activeOpacity={0.6}
              >
                <MaterialCommunityIcons name="plus" size={18} color={Colors.accent} />
              </TouchableOpacity>
            </View>
          </View>
        )}
        <View style={styles.divider} />

        {/* Tahajjud */}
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
              {t('tahajjud', lang)}
            </Text>
          </View>
        </TouchableOpacity>
        {extraData.tahajjud === 1 && (
          <View style={styles.rakatInputRow}>
            <Text style={styles.rakatInputLabel}>{t('rakats', lang)}:</Text>
            <View style={styles.rakatStepperRow}>
              <TouchableOpacity
                onPress={() => handleRakatsIncrement('tahajjud_rakats', -1)}
                style={[styles.rakatStepperBtn, extraData.tahajjud_rakats <= 0 && styles.rakatStepperBtnDisabled]}
                disabled={extraData.tahajjud_rakats <= 0}
                activeOpacity={0.6}
              >
                <MaterialCommunityIcons name="minus" size={18} color={extraData.tahajjud_rakats <= 0 ? Colors.divider : Colors.accent} />
              </TouchableOpacity>
              <Text style={styles.rakatStepperValue}>
                {lang === 'bn' ? toBanglaNum(extraData.tahajjud_rakats || 0) : (extraData.tahajjud_rakats || 0)}
              </Text>
              <TouchableOpacity
                onPress={() => handleRakatsIncrement('tahajjud_rakats', 1)}
                style={styles.rakatStepperBtn}
                activeOpacity={0.6}
              >
                <MaterialCommunityIcons name="plus" size={18} color={Colors.accent} />
              </TouchableOpacity>
            </View>
          </View>
        )}
        <View style={styles.divider} />

        {/* Nafl */}
        <TouchableOpacity
          onPress={() => handleToggleExtra('nafl')}
          activeOpacity={0.7}
          style={styles.extraRow}
        >
          <View style={styles.extraInfo}>
            <MaterialCommunityIcons
              name={extraData.nafl ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
              size={20}
              color={extraData.nafl ? Colors.secondary : Colors.textMuted}
            />
            <Text style={[styles.extraName, extraData.nafl && { color: Colors.secondary }]}>
              {t('nafl', lang)}
            </Text>
          </View>
        </TouchableOpacity>
        {extraData.nafl === 1 && (
          <View style={styles.rakatInputRow}>
            <Text style={styles.rakatInputLabel}>{t('rakats', lang)}:</Text>
            <View style={styles.rakatStepperRow}>
              <TouchableOpacity
                onPress={() => handleRakatsIncrement('nafl_rakats', -1)}
                style={[styles.rakatStepperBtn, extraData.nafl_rakats <= 0 && styles.rakatStepperBtnDisabled]}
                disabled={extraData.nafl_rakats <= 0}
                activeOpacity={0.6}
              >
                <MaterialCommunityIcons name="minus" size={18} color={extraData.nafl_rakats <= 0 ? Colors.divider : Colors.secondary} />
              </TouchableOpacity>
              <Text style={styles.rakatStepperValue}>
                {lang === 'bn' ? toBanglaNum(extraData.nafl_rakats || 0) : (extraData.nafl_rakats || 0)}
              </Text>
              <TouchableOpacity
                onPress={() => handleRakatsIncrement('nafl_rakats', 1)}
                style={styles.rakatStepperBtn}
                activeOpacity={0.6}
              >
                <MaterialCommunityIcons name="plus" size={18} color={Colors.secondary} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Card>

      <View style={styles.bottomPadding} />
    </ScrollView>
    </KeyboardAvoidingView>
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
  rakatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 36,
    paddingVertical: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  rakatInputLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginRight: Spacing.sm,
  },
  rakatStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rakatStepperBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rakatStepperBtnDisabled: {
    opacity: 0.5,
  },
  rakatStepperValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    minWidth: 36,
    textAlign: 'center',
  },
  bottomPadding: {
    height: 100,
  },
});
