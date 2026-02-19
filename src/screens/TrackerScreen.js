import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import SegmentedControl from '../components/SegmentedControl';
import SalahTracker from './SalahTracker';
import RozaTracker from './RozaTracker';
import QuranTracker from './QuranTracker';
import { Colors, Spacing } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { t } from '../constants/i18n';

export default function TrackerScreen() {
  const { language } = useApp();
  const [activeTab, setActiveTab] = useState(0);
  const TABS = [t('salah', language), t('quran', language), t('roza', language)];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <SegmentedControl
          segments={TABS}
          activeIndex={activeTab}
          onPress={setActiveTab}
        />
      </View>
      <View style={styles.content}>
        {activeTab === 0 && <SalahTracker />}
        {activeTab === 1 && <QuranTracker />}
        {activeTab === 2 && <RozaTracker />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  content: {
    flex: 1,
  },
});
