import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  FlatList,
  Switch,
  Linking,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import Card from '../components/Card';
import { Colors, Spacing, BorderRadius, Shadows } from '../constants/theme';
import { CALCULATION_METHODS, MADHAB_OPTIONS } from '../constants/prayerMethods';
import { useApp } from '../context/AppContext';
import { exportAllData, importAllData, resetAllData } from '../db/queries';
import { getToday } from '../utils/dateHelpers';
import { requestNotificationPermissions, cancelAllPrayerNotifications } from '../utils/notifications';
import { t, LANGUAGES } from '../constants/i18n';

const LANGUAGE_OPTIONS = Object.values(LANGUAGES).map((l) => ({
  key: l.key,
  label: l.nativeLabel,
  description: l.label,
}));

const HIJRI_ADJUSTMENTS = [
  { key: '-2', label: '-2' },
  { key: '-1', label: '-1' },
  { key: '0', label: '0' },
  { key: '1', label: '+1' },
  { key: '2', label: '+2' },
];

export default function SettingsScreen() {
  const { settings, updateSetting, location, fetchLocation, refreshPrayerTimes, language } = useApp();
  const [showMethodPicker, setShowMethodPicker] = useState(false);
  const [showMadhabPicker, setShowMadhabPicker] = useState(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const lang = language || 'en';
  const hijriAdj = parseInt(settings.hijriAdjustment) || 0;

  const notificationsEnabled = settings.notificationsEnabled === 'true';
  const notifyAtPrayerTime = settings.notifyAtPrayerTime !== 'false';
  const notifyIfMissed = settings.notifyIfMissed !== 'false';

  const handleToggleNotifications = useCallback(async (value) => {
    if (value) {
      const granted = await requestNotificationPermissions();
      if (!granted) {
        Alert.alert(t('permissionRequired', lang), t('enableNotifInSettings', lang));
        return;
      }
    } else {
      await cancelAllPrayerNotifications();
    }
    await updateSetting('notificationsEnabled', value ? 'true' : 'false');
    if (value) {
      refreshPrayerTimes();
    }
  }, [updateSetting, refreshPrayerTimes]);

  const handleToggleAdhan = useCallback(async (value) => {
    await updateSetting('notifyAtPrayerTime', value ? 'true' : 'false');
    refreshPrayerTimes();
  }, [updateSetting, refreshPrayerTimes]);

  const handleToggleReminder = useCallback(async (value) => {
    await updateSetting('notifyIfMissed', value ? 'true' : 'false');
    refreshPrayerTimes();
  }, [updateSetting, refreshPrayerTimes]);

  const currentMethod = CALCULATION_METHODS.find(
    (m) => m.key === settings.calculationMethod
  ) || CALCULATION_METHODS[0];

  const currentMadhab = MADHAB_OPTIONS.find(
    (m) => m.key === settings.madhab
  ) || MADHAB_OPTIONS[0];

  const handleMethodSelect = useCallback(
    async (method) => {
      await updateSetting('calculationMethod', method.key);
      refreshPrayerTimes();
      setShowMethodPicker(false);
    },
    [updateSetting, refreshPrayerTimes]
  );

  const handleMadhabSelect = useCallback(
    async (madhab) => {
      await updateSetting('madhab', madhab.key);
      refreshPrayerTimes();
      setShowMadhabPicker(false);
    },
    [updateSetting, refreshPrayerTimes]
  );

  const handleLanguageSelect = useCallback(
    async (langOption) => {
      await updateSetting('language', langOption.key);
      setShowLanguagePicker(false);
    },
    [updateSetting]
  );

  const handleHijriAdjust = useCallback(
    async (delta) => {
      const newAdj = hijriAdj + delta;
      if (newAdj >= -2 && newAdj <= 2) {
        await updateSetting('hijriAdjustment', String(newAdj));
      }
    },
    [hijriAdj, updateSetting]
  );

  const handleRefreshLocation = useCallback(async () => {
    setLocationLoading(true);
    const success = await fetchLocation();
    setLocationLoading(false);
    if (success) {
      refreshPrayerTimes();
      Alert.alert(t('locationUpdated', lang), t('locationRefreshed', lang));
    } else {
      Alert.alert(t('locationError', lang), t('couldNotFetchLocation', lang));
    }
  }, [fetchLocation, refreshPrayerTimes]);

  const handleExport = useCallback(async () => {
    try {
      const data = await exportAllData();
      const json = JSON.stringify(data, null, 2);
      const filename = `barakah_backup_${getToday()}.json`;
      const filepath = `${FileSystem.cacheDirectory}${filename}`;

      await FileSystem.writeAsStringAsync(filepath, json);

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(filepath, {
          mimeType: 'application/json',
          dialogTitle: t('saveBackup', lang),
          UTI: 'public.json',
        });
      } else {
        Alert.alert(t('exportComplete', lang), `Backup saved to: ${filepath}`);
      }
    } catch (e) {
      Alert.alert(t('exportError', lang), t('exportFailed', lang) + e.message);
    }
  }, []);

  const handleImport = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const file = result.assets?.[0];
      if (!file) return;

      const content = await FileSystem.readAsStringAsync(file.uri);
      const data = JSON.parse(content);

      if (!data.salah_log && !data.roza_log && !data.dhikr_log) {
        Alert.alert(t('invalidFile', lang), t('invalidBackupFile', lang));
        return;
      }

      Alert.alert(
        t('restoreData', lang),
        t('restoreWarning', lang),
        [
          { text: t('cancel', lang), style: 'cancel' },
          {
            text: t('restore', lang),
            style: 'destructive',
            onPress: async () => {
              try {
                await importAllData(data);
                Alert.alert(t('success', lang), t('dataRestoredSuccess', lang));
              } catch (e) {
                Alert.alert(t('importError', lang), t('failedImport', lang) + e.message);
              }
            },
          },
        ]
      );
    } catch (e) {
      Alert.alert(t('importError', lang), t('failedReadFile', lang) + e.message);
    }
  }, []);

  const handleReset = useCallback(() => {
    Alert.alert(
      t('resetAllData', lang),
      t('resetAllDataConfirm', lang),
      [
        { text: t('cancel', lang), style: 'cancel' },
        {
          text: t('yesDeleteEverything', lang),
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              t('finalConfirmation', lang),
              t('finalDeleteWarning', lang),
              [
                { text: t('cancel', lang), style: 'cancel' },
                {
                  text: t('deleteAll', lang),
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await resetAllData();
                      Alert.alert(t('done', lang), t('allDataReset', lang));
                    } catch (e) {
                      Alert.alert(t('error', lang), t('failedReset', lang) + e.message);
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    );
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Prayer Calculation Method */}
      <Text style={styles.sectionTitle}>{t('prayerSettings', lang)}</Text>
      <Card>
        <TouchableOpacity
          onPress={() => setShowMethodPicker(true)}
          style={styles.settingRow}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="calculator" size={20} color={Colors.primary} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>{t('calculationMethod', lang)}</Text>
              <Text style={styles.settingValue}>{t(currentMethod.labelKey, lang)}</Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          onPress={() => setShowMadhabPicker(true)}
          style={styles.settingRow}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="book-open-variant" size={20} color={Colors.primary} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>{t('madhabForAsr', lang)}</Text>
              <Text style={styles.settingValue}>{t(currentMadhab.labelKey, lang)}</Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity>
      </Card>

      {/* Hijri Date Adjustment */}
      <Text style={styles.sectionTitle}>{t('hijriAdjustment', lang)}</Text>
      <Card>
        <Text style={styles.settingDesc}>{t('hijriAdjustDesc', lang)}</Text>
        <View style={styles.hijriAdjRow}>
          <TouchableOpacity
            onPress={() => handleHijriAdjust(-1)}
            style={styles.hijriAdjButton}
            disabled={hijriAdj <= -2}
          >
            <MaterialCommunityIcons name="minus" size={20} color={hijriAdj <= -2 ? Colors.divider : Colors.primary} />
          </TouchableOpacity>
          <Text style={styles.hijriAdjValue}>{hijriAdj > 0 ? `+${hijriAdj}` : String(hijriAdj)} {t('days', lang)}</Text>
          <TouchableOpacity
            onPress={() => handleHijriAdjust(1)}
            style={styles.hijriAdjButton}
            disabled={hijriAdj >= 2}
          >
            <MaterialCommunityIcons name="plus" size={20} color={hijriAdj >= 2 ? Colors.divider : Colors.primary} />
          </TouchableOpacity>
        </View>
      </Card>

      {/* Language */}
      <Text style={styles.sectionTitle}>{t('language', lang)}</Text>
      <Card>
        <TouchableOpacity
          onPress={() => setShowLanguagePicker(true)}
          style={styles.settingRow}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="translate" size={20} color={Colors.primary} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>{t('appLanguage', lang)}</Text>
              <Text style={styles.settingValue}>{LANGUAGES[lang]?.nativeLabel || t('unknown', lang)}</Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity>
      </Card>

      {/* Notifications */}
      <Text style={styles.sectionTitle}>{t('notifications', lang)}</Text>
      <Card>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="bell-outline" size={20} color={Colors.primary} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>{t('enableNotifications', lang)}</Text>
              <Text style={styles.settingDesc}>{t('getNotifiedPrayer', lang)}</Text>
            </View>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={handleToggleNotifications}
            trackColor={{ false: Colors.divider, true: Colors.primary + '80' }}
            thumbColor={notificationsEnabled ? Colors.primary : Colors.textMuted}
          />
        </View>

        {notificationsEnabled && (
          <>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <MaterialCommunityIcons name="clock-alert-outline" size={20} color={Colors.accent} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>{t('prayerTimeAlert', lang)}</Text>
                  <Text style={styles.settingDesc}>{t('notifyWhenPrayerStarts', lang)}</Text>
                </View>
              </View>
              <Switch
                value={notifyAtPrayerTime}
                onValueChange={handleToggleAdhan}
                trackColor={{ false: Colors.divider, true: Colors.primary + '80' }}
                thumbColor={notifyAtPrayerTime ? Colors.primary : Colors.textMuted}
              />
            </View>

            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <MaterialCommunityIcons name="bell-ring-outline" size={20} color={Colors.warning} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>{t('missedPrayerReminder', lang)}</Text>
                  <Text style={styles.settingDesc}>{t('remindIfNotLogged', lang)}</Text>
                </View>
              </View>
              <Switch
                value={notifyIfMissed}
                onValueChange={handleToggleReminder}
                trackColor={{ false: Colors.divider, true: Colors.primary + '80' }}
                thumbColor={notifyIfMissed ? Colors.primary : Colors.textMuted}
              />
            </View>
          </>
        )}
      </Card>

      {/* Location */}
      <Text style={styles.sectionTitle}>{t('location', lang)}</Text>
      <Card>
        <View style={styles.locationInfo}>
          <MaterialCommunityIcons name="map-marker" size={20} color={Colors.accent} />
          <View style={styles.locationDetails}>
            <Text style={styles.locationName}>{location?.name || t('unknown', lang)}</Text>
            <Text style={styles.locationCoords}>
              {location?.latitude?.toFixed(4)}, {location?.longitude?.toFixed(4)}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={handleRefreshLocation}
          style={styles.refreshButton}
          activeOpacity={0.7}
          disabled={locationLoading}
        >
          <MaterialCommunityIcons
            name="crosshairs-gps"
            size={16}
            color={Colors.white}
          />
          <Text style={styles.refreshButtonText}>
            {locationLoading ? t('detecting', lang) : t('refreshLocation', lang)}
          </Text>
        </TouchableOpacity>
      </Card>

      {/* Data Management */}
      <Text style={styles.sectionTitle}>{t('dataManagement', lang)}</Text>
      <Card>
        <TouchableOpacity
          onPress={handleExport}
          style={styles.settingRow}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="database-export" size={20} color={Colors.success} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>{t('exportData', lang)}</Text>
              <Text style={styles.settingDesc}>{t('saveBackupJson', lang)}</Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          onPress={handleImport}
          style={styles.settingRow}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="database-import" size={20} color={Colors.warning} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>{t('importData', lang)}</Text>
              <Text style={styles.settingDesc}>{t('restoreFromJson', lang)}</Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          onPress={handleReset}
          style={styles.settingRow}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="delete-forever" size={20} color={Colors.error} />
            <View style={styles.settingText}>
              <Text style={[styles.settingLabel, { color: Colors.error }]}>{t('resetAllData', lang)}</Text>
              <Text style={styles.settingDesc}>{t('deleteEverything', lang)}</Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity>
      </Card>

      {/* Feedback */}
      <Card style={styles.settingGroup}>
        <Text style={styles.settingGroupTitle}>{t('feedbackDesc', lang)}</Text>
        <TouchableOpacity
          style={styles.settingRow}
          onPress={() => Linking.openURL('https://github.com/lauhemahfus/barakah/issues/new?labels=bug&template=bug_report.md')}
        >
          <MaterialCommunityIcons name="bug-outline" size={20} color={Colors.textPrimary} />
          <Text style={styles.settingLabel}>{t('reportBug', lang)}</Text>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity>
        <View style={styles.settingDivider} />
        <TouchableOpacity
          style={styles.settingRow}
          onPress={() => Linking.openURL('https://github.com/lauhemahfus/barakah/issues/new?labels=enhancement&template=feature_request.md')}
        >
          <MaterialCommunityIcons name="lightbulb-outline" size={20} color={Colors.textPrimary} />
          <Text style={styles.settingLabel}>{t('requestFeature', lang)}</Text>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity>
      </Card>

      {/* App Info */}
      <View style={styles.appInfo}>
        <Text style={styles.appName}>{t('appName', lang)}</Text>
        <Text style={styles.appVersion}>{t('version', lang)} 1.0.0</Text>
        <Text style={styles.appTagline}>{t('yourIslamicCompanion', lang)}</Text>
      </View>

      <View style={styles.bottomPadding} />

      {/* Method Picker Modal */}
      <PickerModal
        visible={showMethodPicker}
        onClose={() => setShowMethodPicker(false)}
        title={t('calculationMethod', lang)}
        data={CALCULATION_METHODS}
        selectedKey={currentMethod.key}
        onSelect={handleMethodSelect}
        lang={lang}
      />

      {/* Madhab Picker Modal */}
      <PickerModal
        visible={showMadhabPicker}
        onClose={() => setShowMadhabPicker(false)}
        title={t('madhabForAsr', lang)}
        data={MADHAB_OPTIONS}
        selectedKey={currentMadhab.key}
        onSelect={handleMadhabSelect}
        lang={lang}
      />

      {/* Language Picker Modal */}
      <PickerModal
        visible={showLanguagePicker}
        onClose={() => setShowLanguagePicker(false)}
        title={t('selectLanguage', lang)}
        data={LANGUAGE_OPTIONS}
        selectedKey={lang}
        onSelect={handleLanguageSelect}
      />
    </ScrollView>
  );
}

function PickerModal({ visible, onClose, title, data, selectedKey, onSelect, lang }) {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.container}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={data}
            keyExtractor={(item) => item.key}
            renderItem={({ item }) => {
              const label = item.labelKey ? t(item.labelKey, lang) : item.label;
              const desc = item.descKey ? t(item.descKey, lang) : item.description;
              return (
              <TouchableOpacity
                onPress={() => onSelect(item)}
                style={[
                  modalStyles.item,
                  item.key === selectedKey && modalStyles.itemActive,
                ]}
                activeOpacity={0.7}
              >
                <View style={modalStyles.itemContent}>
                  <Text
                    style={[
                      modalStyles.itemLabel,
                      item.key === selectedKey && modalStyles.itemLabelActive,
                    ]}
                  >
                    {label}
                  </Text>
                  {desc && (
                    <Text style={modalStyles.itemDesc}>{desc}</Text>
                  )}
                </View>
                {item.key === selectedKey && (
                  <MaterialCommunityIcons name="check" size={20} color={Colors.primary} />
                )}
              </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  itemActive: {
    backgroundColor: Colors.primary + '10',
  },
  itemContent: {
    flex: 1,
  },
  itemLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  itemLabelActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  itemDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
    marginTop: Spacing.md,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  settingValue: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  settingDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: Spacing.sm,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  locationDetails: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  locationName: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  locationCoords: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm + 2,
  },
  refreshButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.white,
    marginLeft: Spacing.sm,
  },
  appInfo: {
    alignItems: 'center',
    marginTop: Spacing.xxxl,
    paddingVertical: Spacing.xl,
  },
  appName: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary,
  },
  appVersion: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 4,
  },
  appTagline: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
    fontStyle: 'italic',
  },
  hijriAdjRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.md,
    gap: Spacing.lg,
  },
  hijriAdjButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hijriAdjValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
    minWidth: 80,
    textAlign: 'center',
  },
  bottomPadding: {
    height: 120,
  },
});
