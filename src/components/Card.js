import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors, BorderRadius, Shadows, Spacing } from '../constants/theme';

export default React.memo(function Card({ children, style, raised = false }) {
  return (
    <View style={[styles.card, raised && styles.raised, style]}>
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  raised: {
    backgroundColor: Colors.surfaceRaised,
    ...Shadows.cardRaised,
  },
});
