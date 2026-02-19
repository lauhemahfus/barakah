import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, BorderRadius, Spacing } from '../constants/theme';

export default React.memo(function ProgressBar({
  progress = 0,
  height = 8,
  color = Colors.primary,
  bgColor = Colors.divider,
  label,
  showPercent = false,
  style,
}) {
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  const percent = Math.round(clampedProgress * 100);

  return (
    <View style={[styles.container, style]}>
      {(label || showPercent) && (
        <View style={styles.header}>
          {label && <Text style={styles.label}>{label}</Text>}
          {showPercent && <Text style={styles.percent}>{percent}%</Text>}
        </View>
      )}
      <View style={[styles.track, { height, backgroundColor: bgColor }]}>
        <View
          style={[
            styles.fill,
            {
              height,
              backgroundColor: color,
              width: `${percent}%`,
            },
          ]}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  percent: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  track: {
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: BorderRadius.full,
  },
});
