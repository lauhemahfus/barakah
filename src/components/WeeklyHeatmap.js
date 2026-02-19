import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius } from '../constants/theme';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * WeeklyHeatmap - Shows a 7-day heatmap grid
 * @param {Array} data - Array of { date, value, maxValue } for each day
 * @param {string} color - Base color for the heatmap
 * @param {string} label - Label for the heatmap
 */
export default React.memo(function WeeklyHeatmap({ data = [], color = Colors.primary, label = '' }) {
  const maxVal = Math.max(...data.map((d) => d.value || 0), 1);

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.grid}>
        {DAY_LABELS.map((dayLabel, index) => {
          const dayData = data[index] || { value: 0 };
          const intensity = dayData.value > 0 ? Math.max(0.15, dayData.value / maxVal) : 0;
          const cellColor = dayData.value > 0 ? color : Colors.surfaceRaised;

          return (
            <View key={dayLabel} style={styles.dayColumn}>
              <View
                style={[
                  styles.cell,
                  {
                    backgroundColor: dayData.value > 0
                      ? `${color}${Math.round(intensity * 255).toString(16).padStart(2, '0')}`
                      : Colors.surfaceRaised,
                  },
                ]}
              >
                {dayData.value > 0 && (
                  <Text style={[styles.cellValue, { color: intensity > 0.6 ? Colors.white : color }]}>
                    {dayData.value}
                  </Text>
                )}
              </View>
              <Text style={styles.dayLabel}>{dayLabel}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayColumn: {
    alignItems: 'center',
    flex: 1,
  },
  cell: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellValue: {
    fontSize: 11,
    fontWeight: '700',
  },
  dayLabel: {
    fontSize: 9,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 4,
    textTransform: 'uppercase',
  },
});
