import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing, withAlpha } from '@/theme';

const STEPS = ['Offre', 'Mobile Money', 'Confirmation'];

export function PaymentSteps({ currentStep }: { currentStep: 1 | 2 | 3 }) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityValue={{ now: currentStep, min: 1, max: 3 }}>
      {STEPS.map((label, idx) => {
        const stepNum = idx + 1;
        const done = stepNum < currentStep;
        const active = stepNum === currentStep;
        return (
          <View key={label} style={styles.stepItem}>
            <View
              style={[
                styles.dot,
                done && styles.dotDone,
                active && styles.dotActive,
              ]}
            >
              <Text style={[styles.dotText, (done || active) && styles.dotTextActive]}>
                {stepNum}
              </Text>
            </View>
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.well,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  stepItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dotDone: {
    backgroundColor: withAlpha(colors.success, 0.16),
    borderColor: colors.success,
  },
  dotText: { fontFamily: fonts.uiSemi, fontSize: 11, color: colors.textMuted },
  dotTextActive: { color: colors.text },
  label: { fontFamily: fonts.uiMedium, fontSize: 12, color: colors.textMuted },
  labelActive: { color: colors.text },
});
