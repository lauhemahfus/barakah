import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { Colors, BorderRadius, Spacing } from '../constants/theme';

export default React.memo(function CounterCircle({ count, goal, onPress, size = 200 }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      <Text style={styles.count}>{count}</Text>
      {goal > 0 && <Text style={styles.goal}>/ {goal}</Text>}
      <Text style={styles.tapHint}>Tap to count</Text>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  circle: {
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.primary,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 8,
  },
  count: {
    fontSize: 52,
    fontWeight: '700',
    color: Colors.primary,
  },
  goal: {
    fontSize: 18,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: -4,
  },
  tapHint: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
    letterSpacing: 0.5,
  },
});
