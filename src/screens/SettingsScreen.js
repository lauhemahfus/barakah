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

export default function SettingsScreen() {
  const { settings, updateSetting, location, fetchLocation, refreshPrayerTimes } = useApp();
  const [showMethodPicker, setShowMethodPicker] = useState(false);
  const [showMadhabPicker, setShowMadhabPicker] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const notificationsEnabled = settings.notificationsEnabled === 'true';
  const notifyAtPrayerTime = settings.notifyAtPrayerTime !== 'false';
  const notifyIfMissed = settings.notifyIfMissed !== 'false';

  const handleToggleNotifications = useCallback(async (value) => {
    if (value) {
      const granted = await requestNotificationPermissions();
      if (!granted) {
        Alert.alert('Permission Required', 'Please enable notifications in your device settings.');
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

  const handleRefreshLocation = useCallback(async () => {
    setLocationLoading(true);
    const success = await fetchLocation();
    setLocationLoading(false);
    if (success) {
      refreshPrayerTimes();
      Alert.alert('Location Updated', 'Your location has been refreshed.');
    } else {
      Alert.alert('Location Error', 'Could not fetch your location. Please check permissions.');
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
          dialogTitle: 'Save Barakah Backup',
          UTI: 'public.json',
        });
      } else {
        Alert.alert('Export Complete', `Backup saved to: ${filepath}`);
      }
    } catch (e) {
      Alert.alert('Export Error', 'Failed to export data: ' + e.message);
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
        Alert.alert('Invalid File', 'This file does not contain valid Barakah backup data.');
        return;
      }

      Alert.alert(
        'Restore Data',
        'This will replace ALL existing data. This action cannot be undone. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Restore',
            style: 'destructive',
            onPress: async () => {
              try {
                await importAllData(data);
                Alert.alert('Success', 'Data restored successfully! Please restart the app for full effect.');
              } catch (e) {
                Alert.alert('Import Error', 'Failed to import data: ' + e.message);
              }
            },
          },
        ]
      );
    } catch (e) {
      Alert.alert('Import Error', 'Failed to read the file: ' + e.message);
    }
  }, []);

  const handleReset = useCallback(() => {
    Alert.alert(
      'Reset All Data',
      'Are you sure you want to delete ALL data? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Delete Everything',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Final Confirmation',
              'This is your last chance. All salah, roza, quran, dhikr data and settings will be permanently deleted.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'DELETE ALL',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await resetAllData();
                      Alert.alert('Done', 'All data has been reset.');
                    } catch (e) {
                      Alert.alert('Error', 'Failed to reset: ' + e.message);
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
      <Text style={styles.sectionTitle}>Prayer Settings</Text>
      <Card>
        <TouchableOpacity
          onPress={() => setShowMethodPicker(true)}
          style={styles.settingRow}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="calculator" size={20} color={Colors.primary} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Calculation Method</Text>
              <Text style={styles.settingValue}>{currentMethod.label}</Text>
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
              <Text style={styles.settingLabel}>Madhab (for Asr)</Text>
              <Text style={styles.settingValue}>{currentMadhab.label}</Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity>
      </Card>

      {/* Notifications */}
      <Text style={styles.sectionTitle}>Notifications</Text>
      <Card>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="bell-outline" size={20} color={Colors.primary} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Enable Notifications</Text>
              <Text style={styles.settingDesc}>Get notified for prayer times</Text>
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
                  <Text style={styles.settingLabel}>Prayer Time Alert</Text>
                  <Text style={styles.settingDesc}>Notify when prayer time starts</Text>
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
                  <Text style={styles.settingLabel}>Missed Prayer Reminder</Text>
                  <Text style={styles.settingDesc}>Remind 30 min after if not logged</Text>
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
      <Text style={styles.sectionTitle}>Location</Text>
      <Card>
        <View style={styles.locationInfo}>
          <MaterialCommunityIcons name="map-marker" size={20} color={Colors.accent} />
          <View style={styles.locationDetails}>
            <Text style={styles.locationName}>{location?.name || 'Unknown'}</Text>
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
            {locationLoading ? 'Detecting...' : 'Refresh Location'}
          </Text>
        </TouchableOpacity>
      </Card>

      {/* Data Management */}
      <Text style={styles.sectionTitle}>Data Management</Text>
      <Card>
        <TouchableOpacity
          onPress={handleExport}
          style={styles.settingRow}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <MaterialCommunityIcons name="database-export" size={20} color={Colors.success} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Export Data</Text>
              <Text style={styles.settingDesc}>Save backup as JSON file</Text>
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
              <Text style={styles.settingLabel}>Import Data</Text>
              <Text style={styles.settingDesc}>Restore from JSON backup</Text>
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
              <Text style={[styles.settingLabel, { color: Colors.error }]}>Reset All Data</Text>
              <Text style={styles.settingDesc}>Delete everything permanently</Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity>
      </Card>

      {/* App Info */}
      <View style={styles.appInfo}>
        <Text style={styles.appName}>Barakah</Text>
        <Text style={styles.appVersion}>Version 1.0.0</Text>
        <Text style={styles.appTagline}>Your Islamic Companion</Text>
      </View>

      <View style={styles.bottomPadding} />

      {/* Method Picker Modal */}
      <PickerModal
        visible={showMethodPicker}
        onClose={() => setShowMethodPicker(false)}
        title="Calculation Method"
        data={CALCULATION_METHODS}
        selectedKey={currentMethod.key}
        onSelect={handleMethodSelect}
      />

      {/* Madhab Picker Modal */}
      <PickerModal
        visible={showMadhabPicker}
        onClose={() => setShowMadhabPicker(false)}
        title="Madhab"
        data={MADHAB_OPTIONS}
        selectedKey={currentMadhab.key}
        onSelect={handleMadhabSelect}
      />
    </ScrollView>
  );
}

function PickerModal({ visible, onClose, title, data, selectedKey, onSelect }) {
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
            renderItem={({ item }) => (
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
                    {item.label}
                  </Text>
                  {item.description && (
                    <Text style={modalStyles.itemDesc}>{item.description}</Text>
                  )}
                </View>
                {item.key === selectedKey && (
                  <MaterialCommunityIcons name="check" size={20} color={Colors.primary} />
                )}
              </TouchableOpacity>
            )}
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
  bottomPadding: {
    height: 120,
  },
});
