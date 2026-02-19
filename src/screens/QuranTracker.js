import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import { Colors, Spacing, BorderRadius, Shadows } from '../constants/theme';
import { getQuranForDate, addQuranEntry, deleteQuranEntry } from '../db/queries';
import { getToday, formatDate, formatDateBangla, addDays, subtractDays } from '../utils/dateHelpers';
import { useApp } from '../context/AppContext';
import { t, toBanglaNum } from '../constants/i18n';

export default function QuranTracker() {
  const { language } = useApp();
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [entries, setEntries] = useState([]);
  const [showForm, setShowForm] = useState(false);

  const [surahStart, setSurahStart] = useState('');
  const [ayatStart, setAyatStart] = useState('');
  const [surahEnd, setSurahEnd] = useState('');
  const [ayatEnd, setAyatEnd] = useState('');
  const [notes, setNotes] = useState('');

  const loadData = useCallback(async () => {
    try {
      const data = await getQuranForDate(selectedDate);
      setEntries(data);
    } catch (e) {
      console.warn('Failed to load quran data:', e);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdd = useCallback(async () => {
    if (!surahStart.trim() || !ayatStart.trim()) {
      Alert.alert(t('missingInfo', language), t('enterSurahAyat', language));
      return;
    }

    await addQuranEntry(
      selectedDate,
      surahStart.trim(),
      parseInt(ayatStart) || 0,
      surahEnd.trim() || surahStart.trim(),
      parseInt(ayatEnd) || parseInt(ayatStart) || 0,
      notes.trim()
    );

    setSurahStart('');
    setAyatStart('');
    setSurahEnd('');
    setAyatEnd('');
    setNotes('');
    setShowForm(false);
    await loadData();
  }, [selectedDate, surahStart, ayatStart, surahEnd, ayatEnd, notes, loadData]);

  const handleDelete = useCallback(
    async (id) => {
      Alert.alert(t('deleteEntry', language), t('removeQuranEntry', language), [
        { text: t('cancel', language), style: 'cancel' },
        {
          text: t('delete', language),
          style: 'destructive',
          onPress: async () => {
            await deleteQuranEntry(id);
            await loadData();
          },
        },
      ]);
    },
    [loadData]
  );

  const goBack = () => setSelectedDate((d) => subtractDays(d, 1));
  const goForward = () => {
    const tomorrow = addDays(selectedDate, 1);
    if (tomorrow <= getToday()) {
      setSelectedDate(tomorrow);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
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

        {/* Entries Count */}
        <View style={styles.entryCount}>
          <MaterialCommunityIcons name="book-open-variant" size={18} color={Colors.primary} />
          <Text style={styles.entryCountText}>
            {language === 'bn' ? toBanglaNum(entries.length) : entries.length} {entries.length === 1 ? t('entry', language) : t('entries', language)} {t('todayEntries', language)}
          </Text>
        </View>

        {/* Add Button / Form */}
        {!showForm ? (
          <TouchableOpacity
            onPress={() => setShowForm(true)}
            activeOpacity={0.7}
            style={styles.addButton}
          >
            <MaterialCommunityIcons name="plus" size={20} color={Colors.white} />
            <Text style={styles.addButtonText}>{t('logQuranReading', language)}</Text>
          </TouchableOpacity>
        ) : (
          <Card style={styles.formCard}>
            <Text style={styles.formTitle}>{t('logReading', language)}</Text>

            <Text style={styles.inputLabel}>{t('from', language)}</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={[styles.input, styles.inputFlex]}
                placeholder={t('surahNameNumber', language)}
                placeholderTextColor={Colors.textMuted}
                value={surahStart}
                onChangeText={setSurahStart}
              />
              <TextInput
                style={[styles.input, styles.inputSmall]}
                placeholder={t('ayat', language)}
                placeholderTextColor={Colors.textMuted}
                value={ayatStart}
                onChangeText={setAyatStart}
                keyboardType="numeric"
              />
            </View>

            <Text style={styles.inputLabel}>{t('to', language)}</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={[styles.input, styles.inputFlex]}
                placeholder={t('surahNameNumber', language)}
                placeholderTextColor={Colors.textMuted}
                value={surahEnd}
                onChangeText={setSurahEnd}
              />
              <TextInput
                style={[styles.input, styles.inputSmall]}
                placeholder={t('ayat', language)}
                placeholderTextColor={Colors.textMuted}
                value={ayatEnd}
                onChangeText={setAyatEnd}
                keyboardType="numeric"
              />
            </View>

            <TextInput
              style={[styles.input, styles.notesInput]}
              placeholder={t('notesOptional', language)}
              placeholderTextColor={Colors.textMuted}
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            <View style={styles.formActions}>
              <TouchableOpacity
                onPress={() => setShowForm(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelText}>{t('cancel', language)}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleAdd}
                activeOpacity={0.7}
                style={styles.saveButton}
              >
                <Text style={styles.saveText}>{t('save', language)}</Text>
              </TouchableOpacity>
            </View>
          </Card>
        )}

        {/* Entries List */}
        {entries.length === 0 && !showForm ? (
          <EmptyState
            icon="book-open-page-variant-outline"
            title={t('noReadingsLogged', language)}
            subtitle={t('tapToLogReading', language)}
          />
        ) : (
          entries.map((entry) => (
            <Card key={entry.id} style={styles.entryCard}>
              <View style={styles.entryHeader}>
                <View style={styles.entryRange}>
                  <Text style={styles.entryText}>
                    {entry.surah_start} : {entry.ayat_start}
                  </Text>
                  <MaterialCommunityIcons
                    name="arrow-right"
                    size={14}
                    color={Colors.textMuted}
                    style={styles.arrowIcon}
                  />
                  <Text style={styles.entryText}>
                    {entry.surah_end} : {entry.ayat_end}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleDelete(entry.id)}
                  style={styles.deleteButton}
                >
                  <MaterialCommunityIcons name="close" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
              {entry.notes ? (
                <Text style={styles.entryNotes}>{entry.notes}</Text>
              ) : null}
            </Card>
          ))
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
  entryCount: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  entryCountText: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginLeft: Spacing.xs,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md + 2,
    marginBottom: Spacing.lg,
    ...Shadows.card,
  },
  addButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.white,
    marginLeft: Spacing.sm,
  },
  formCard: {
    marginBottom: Spacing.lg,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  inputRow: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 1.5,
    borderColor: Colors.divider,
  },
  inputFlex: {
    flex: 1,
  },
  inputSmall: {
    width: 80,
  },
  notesInput: {
    minHeight: 60,
    textAlignVertical: 'top',
    marginBottom: Spacing.md,
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.md,
  },
  cancelButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.md,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  saveButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
  },
  saveText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.white,
  },
  entryCard: {
    marginBottom: Spacing.sm,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  entryRange: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  entryText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  arrowIcon: {
    marginHorizontal: Spacing.sm,
  },
  deleteButton: {
    padding: Spacing.xs,
  },
  entryNotes: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    fontStyle: 'italic',
  },
  bottomPadding: {
    height: 100,
  },
});
