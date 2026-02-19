import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  Vibration,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ProgressRing from '../components/ProgressRing';
import Card from '../components/Card';
import { Colors, Spacing, BorderRadius, Shadows } from '../constants/theme';
import { DEFAULT_DHIKR } from '../constants/data';
import {
  getDhikrForDate,
  incrementDhikr,
  resetDhikr,
} from '../db/queries';
import { getToday } from '../utils/dateHelpers';
import { useApp } from '../context/AppContext';
import { t, toBanglaNum } from '../constants/i18n';

const FREE_COUNTER = { name: 'freeCounter', isFreeCounter: true, arabic: '', meaningKey: 'plainCounter', goal: 0 };

export default function DhikrScreen() {
  const { language } = useApp();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [dhikrList, setDhikrList] = useState([FREE_COUNTER, ...DEFAULT_DHIKR]);
  const [counts, setCounts] = useState({});
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customGoal, setCustomGoal] = useState('33');
  const [editingGoalIndex, setEditingGoalIndex] = useState(null);
  const [editGoalValue, setEditGoalValue] = useState('');
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const today = getToday();
  const selected = dhikrList[selectedIndex];
  const currentCount = counts[selected?.name] || 0;
  const currentGoal = selected?.goal || 0;
  const hasGoal = currentGoal > 0;
  const progress = hasGoal ? Math.min(currentCount / currentGoal, 1) : 0;

  const loadCounts = useCallback(async () => {
    try {
      const data = await getDhikrForDate(today);
      const mapped = {};
      data.forEach((d) => {
        mapped[d.dhikr_name] = d.count;
      });
      setCounts(mapped);
    } catch (e) {
      console.warn('Failed to load dhikr counts:', e);
    }
  }, [today]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  const handleTap = useCallback(async () => {
    if (!selected) return;

    Vibration.vibrate(10);

    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.93,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    const newCount = await incrementDhikr(today, selected.name, selected.goal);
    setCounts((prev) => ({ ...prev, [selected.name]: newCount }));

    if (hasGoal && newCount === selected.goal) {
      Vibration.vibrate([0, 100, 50, 100]);
    }
  }, [today, selected, scaleAnim, hasGoal]);

  const handleReset = useCallback(async () => {
    if (!selected) return;
    Alert.alert(t('resetCounter', language), t('resetCounterConfirm', language, { name: selected.isFreeCounter ? t('freeCounter', language) : selected.name }), [
      { text: t('cancel', language), style: 'cancel' },
      {
        text: t('reset', language),
        style: 'destructive',
        onPress: async () => {
          await resetDhikr(today, selected.name);
          setCounts((prev) => ({ ...prev, [selected.name]: 0 }));
        },
      },
    ]);
  }, [today, selected]);

  const handleAddCustom = useCallback(() => {
    if (!customName.trim()) {
      Alert.alert(t('missingName', language), t('enterDhikrName', language));
      return;
    }
    const goal = parseInt(customGoal) || 0;
    setDhikrList((prev) => [
      ...prev,
      { name: customName.trim(), arabic: '', meaningKey: 'customDhikr', goal },
    ]);
    setSelectedIndex(dhikrList.length);
    setCustomName('');
    setCustomGoal('33');
    setShowCustomForm(false);
  }, [customName, customGoal, dhikrList.length]);

  const handleEditGoal = useCallback((index) => {
    setEditingGoalIndex(index);
    setEditGoalValue(String(dhikrList[index].goal));
  }, [dhikrList]);

  const handleSaveGoal = useCallback(() => {
    if (editingGoalIndex === null) return;
    const newGoal = parseInt(editGoalValue) || 0;
    setDhikrList((prev) => {
      const updated = [...prev];
      updated[editingGoalIndex] = { ...updated[editingGoalIndex], goal: newGoal };
      return updated;
    });
    setEditingGoalIndex(null);
    setEditGoalValue('');
  }, [editingGoalIndex, editGoalValue]);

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
      {/* Current Dhikr Info — shown above the counter */}
      {selected && !selected.isFreeCounter && (
        <Card style={styles.dhikrInfoCard}>
          {selected.arabic ? (
            <Text style={styles.arabic}>{selected.arabic}</Text>
          ) : null}
          <Text style={styles.dhikrName}>
            {selected.nameKey ? t(selected.nameKey, language) : selected.name}
          </Text>
          <Text style={styles.dhikrMeaning}>{t(selected.meaningKey || 'customDhikr', language)}</Text>
        </Card>
      )}

      {/* Counter with Progress Ring */}
      <View style={styles.counterSection}>
        {hasGoal ? (
          <ProgressRing
            progress={progress}
            size={220}
            strokeWidth={12}
            color={currentCount >= currentGoal ? Colors.success : Colors.primary}
          >
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <TouchableOpacity
                onPress={handleTap}
                activeOpacity={0.85}
                style={styles.counterCircle}
              >
                <Text style={styles.counterCount}>{language === 'bn' ? toBanglaNum(currentCount) : currentCount}</Text>
                <Text style={styles.counterGoal}>/ {language === 'bn' ? toBanglaNum(currentGoal) : currentGoal}</Text>
                <Text style={styles.tapHint}>{t('tapToCount', language)}</Text>
              </TouchableOpacity>
            </Animated.View>
          </ProgressRing>
        ) : (
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
              onPress={handleTap}
              activeOpacity={0.85}
              style={styles.freeCounterCircle}
            >
              <Text style={styles.freeCounterCount}>{language === 'bn' ? toBanglaNum(currentCount) : currentCount}</Text>
              <Text style={styles.tapHint}>{t('tapToCount', language)}</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {hasGoal && currentCount >= currentGoal && (
          <View style={styles.completedBadge}>
            <MaterialCommunityIcons name="check-circle" size={16} color={Colors.success} />
            <Text style={styles.completedText}>{t('goalReached', language)}</Text>
          </View>
        )}
      </View>

      {/* Reset Button */}
      <TouchableOpacity
        onPress={handleReset}
        style={styles.resetButton}
        activeOpacity={0.7}
      >
        <MaterialCommunityIcons name="restart" size={18} color={Colors.textMuted} />
        <Text style={styles.resetText}>{t('resetCounter', language)}</Text>
      </TouchableOpacity>

      {/* Dhikr Selector */}
      <Text style={styles.sectionTitle}>{t('chooseDhikr', language)}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.dhikrSelector}
      >
        {dhikrList.map((dhikr, index) => {
          const count = counts[dhikr.name] || 0;
          const isActive = index === selectedIndex;
          const isDone = dhikr.goal > 0 && count >= dhikr.goal;
          const isFree = dhikr.goal === 0;
          return (
            <TouchableOpacity
              key={`${dhikr.name}-${index}`}
              onPress={() => setSelectedIndex(index)}
              onLongPress={() => {
                if (index > 0) handleEditGoal(index);
              }}
              activeOpacity={0.7}
              style={[
                styles.dhikrChip,
                isActive && styles.dhikrChipActive,
                isDone && !isActive && styles.dhikrChipDone,
              ]}
            >
              {isDone && (
                <MaterialCommunityIcons
                  name="check"
                  size={12}
                  color={isActive ? Colors.white : Colors.success}
                  style={styles.chipCheck}
                />
              )}
              {isFree && (
                <MaterialCommunityIcons
                  name="infinity"
                  size={14}
                  color={isActive ? Colors.white : Colors.textMuted}
                  style={styles.chipCheck}
                />
              )}
              <Text
                style={[
                  styles.dhikrChipText,
                  isActive && styles.dhikrChipTextActive,
                ]}
                numberOfLines={1}
              >
                {dhikr.isFreeCounter ? t('freeCounter', language) : (dhikr.nameKey ? t(dhikr.nameKey, language) : dhikr.name)}
              </Text>
              <Text
                style={[
                  styles.dhikrChipCount,
                  isActive && styles.dhikrChipCountActive,
                ]}
              >
                {isFree
                  ? (language === 'bn' ? toBanglaNum(count) : count)
                  : `${language === 'bn' ? toBanglaNum(count) : count}/${language === 'bn' ? toBanglaNum(dhikr.goal) : dhikr.goal}`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Edit Goal Dialog */}
      {editingGoalIndex !== null && (
        <Card style={styles.editGoalCard}>
          <Text style={styles.editGoalTitle}>
            {t('setGoalFor', language)} {dhikrList[editingGoalIndex]?.isFreeCounter ? t('freeCounter', language) : dhikrList[editingGoalIndex]?.name}
          </Text>
          <TextInput
            style={styles.customInput}
            placeholder={t('goalNoGoal', language)}
            placeholderTextColor={Colors.textMuted}
            value={editGoalValue}
            onChangeText={setEditGoalValue}
            keyboardType="numeric"
            color={Colors.textPrimary}
            autoFocus
          />
          <View style={styles.customActions}>
            <TouchableOpacity onPress={() => setEditingGoalIndex(null)}>
              <Text style={styles.cancelText}>{t('cancel', language)}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSaveGoal} style={styles.addBtn}>
              <Text style={styles.addBtnText}>{t('save', language)}</Text>
            </TouchableOpacity>
          </View>
        </Card>
      )}

      {/* Add Custom Dhikr */}
      {!showCustomForm ? (
        <TouchableOpacity
          onPress={() => setShowCustomForm(true)}
          style={styles.addCustomButton}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="plus" size={16} color={Colors.primary} />
          <Text style={styles.addCustomText}>{t('addCustomDhikr', language)}</Text>
        </TouchableOpacity>
      ) : (
        <Card style={styles.customForm}>
          <TextInput
            style={styles.customInput}
            placeholder={t('dhikrName', language)}
            placeholderTextColor={Colors.textMuted}
            value={customName}
            onChangeText={setCustomName}
            color={Colors.textPrimary}
          />
          <TextInput
            style={[styles.customInput, styles.customInputSmall]}
            placeholder={t('goalNoGoal', language)}
            placeholderTextColor={Colors.textMuted}
            value={customGoal}
            onChangeText={setCustomGoal}
            keyboardType="numeric"
            color={Colors.textPrimary}
          />
          <View style={styles.customActions}>
            <TouchableOpacity onPress={() => setShowCustomForm(false)}>
              <Text style={styles.cancelText}>{t('cancel', language)}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleAddCustom} style={styles.addBtn}>
              <Text style={styles.addBtnText}>{t('add', language)}</Text>
            </TouchableOpacity>
          </View>
        </Card>
      )}

      <View style={styles.bottomPadding} />
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  counterSection: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  counterCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.cardRaised,
  },
  counterCount: {
    fontSize: 48,
    fontWeight: '700',
    color: Colors.primary,
  },
  counterGoal: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: -4,
  },
  freeCounterCircle: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.primary + '30',
    ...Shadows.cardRaised,
  },
  freeCounterCount: {
    fontSize: 56,
    fontWeight: '700',
    color: Colors.primary,
  },
  tapHint: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.md,
    backgroundColor: Colors.success + '15',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.full,
  },
  completedText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.success,
    marginLeft: Spacing.xs,
  },
  dhikrInfoCard: {
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  arabic: {
    fontSize: 24,
    color: Colors.primary,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  dhikrName: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  dhikrMeaning: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  resetText: {
    fontSize: 13,
    color: Colors.textMuted,
    marginLeft: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  dhikrSelector: {
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },
  dhikrChip: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginRight: Spacing.sm,
    alignItems: 'center',
    minWidth: 100,
    borderWidth: 1.5,
    borderColor: Colors.divider,
    ...Shadows.subtle,
  },
  dhikrChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dhikrChipDone: {
    borderColor: Colors.success + '50',
  },
  chipCheck: {
    marginBottom: 2,
  },
  dhikrChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  dhikrChipTextActive: {
    color: Colors.white,
    fontWeight: '600',
  },
  dhikrChipCount: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  dhikrChipCountActive: {
    color: 'rgba(255,255,255,0.8)',
  },
  addCustomButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    marginTop: Spacing.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.primary + '50',
    borderRadius: BorderRadius.lg,
  },
  addCustomText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.primary,
    marginLeft: Spacing.xs,
  },
  customForm: {
    marginTop: Spacing.md,
  },
  customInput: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 1.5,
    borderColor: Colors.divider,
    marginBottom: Spacing.md,
  },
  customInputSmall: {
    width: 160,
  },
  customActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  cancelText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  addBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.md,
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.white,
  },
  editGoalCard: {
    marginBottom: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.primary + '30',
  },
  editGoalTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  bottomPadding: {
    height: 120,
  },
});
