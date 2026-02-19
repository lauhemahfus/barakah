import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, BorderRadius, Spacing, Shadows } from '../constants/theme';

export default React.memo(function SegmentedControl({ segments, activeIndex, onPress, style }) {
  return (
    <View style={[styles.container, style]}>
      {segments.map((segment, index) => (
        <TouchableOpacity
          key={index}
          onPress={() => onPress(index)}
          activeOpacity={0.7}
          style={[
            styles.segment,
            index === activeIndex && styles.segmentActive,
          ]}
        >
          <Text
            style={[
              styles.label,
              index === activeIndex && styles.labelActive,
            ]}
          >
            {segment}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceRaised,
    borderRadius: BorderRadius.md,
    padding: 3,
    ...Shadows.subtle,
  },
  segment: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
  },
  segmentActive: {
    backgroundColor: Colors.primary,
    ...Shadows.subtle,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  labelActive: {
    color: Colors.white,
    fontWeight: '600',
  },
});
