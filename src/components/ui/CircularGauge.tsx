import { colors, figureStyle } from '@/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

export function CircularGauge({ value, size = 96, label, variant = 'primary' }: { value: number; size?: number; label?: string; variant?: 'primary' | 'success' }) {
  const v = Math.min(Math.max(value, 0), 1);
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const activeColor = variant === 'success' ? colors.success : colors.primaryContainer;
  
  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}>
      <Svg width={size} height={size}>
        <Circle 
          cx={size / 2} 
          cy={size / 2} 
          r={r} 
          stroke={colors.cardHighest} // surface-container-highest pour le track
          strokeWidth={stroke} 
          fill="none" 
        />
        <Circle 
          cx={size / 2} 
          cy={size / 2} 
          r={r} 
          stroke={activeColor}
          strokeWidth={stroke} 
          fill="none" 
          strokeLinecap="round" // caps arrondis (spec DESIGN.md)
          strokeDasharray={`${c * v} ${c}`} 
          rotation={-90} 
          originX={size / 2} 
          originY={size / 2} 
        />
      </Svg>
      <View style={styles.center}>
        <Text style={styles.text}>{label ?? `${Math.round(v * 100)} %`}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  text: { ...figureStyle, color: colors.text, fontSize: 16 },
});
