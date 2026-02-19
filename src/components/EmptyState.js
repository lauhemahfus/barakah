import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing } from '../constants/theme';

export default React.memo(function EmptyState({ icon = 'inbox-outline', title, subtitle, style }) {
  return (
    <View style={[styles.container, style]}>
      <MaterialCommunityIcons name={icon} size={56} color={Colors.divider} />
      <Text style={styles.title}>{title || 'No data yet'}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl * 2,
    paddingHorizontal: Spacing.xl,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: Spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
    textAlign: 'center',
    lineHeight: 18,
  },
});
