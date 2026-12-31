/**
 * OperatorPicker — sélecteur Mobile Money à 3 slots (pattern signature des maquettes) :
 * [pastille marque colorée 44] [nom + pays/description] [radio custom 20 violet].
 * Carte sélectionnée : liseré violet + glow interne subtil.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { alpha, palette, type } from '../../theme';
import { Icon } from './Icon';
import { OPERATORS, type OperatorId } from '../../lib/constants';

export interface OperatorPickerProps {
  selected: OperatorId | null;
  onSelect: (id: OperatorId) => void;
  operators?: OperatorId[];
  style?: ViewStyle;
}

export function OperatorPicker({ selected, onSelect, operators, style }: OperatorPickerProps) {
  const list = (operators ?? OPERATORS.map((o) => o.id)) as OperatorId[];
  const visible = OPERATORS.filter((o) => list.includes(o.id));

  return (
    <View style={[styles.wrap, style as object]} accessibilityRole="radiogroup" accessibilityLabel="Sélection de l'opérateur Mobile Money">
      {visible.map((op) => {
        const active = selected === op.id;
        return (
          <Pressable
            key={op.id}
            onPress={() => onSelect(op.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={({ pressed }) => [
              styles.card,
              active && styles.cardActive,
              pressed && { opacity: 0.85 },
            ]}
          >
            {/* Slot 1 : pastille marque */}
            <View style={[styles.brand, { backgroundColor: op.tint }]}>
              <Icon name={op.icon} size={20} color={op.color} />
            </View>
            {/* Slot 2 : identité */}
            <View style={styles.identity}>
              <View style={styles.nameRow}>
                <Text style={[type.labelLg, { color: palette.textPrimary }]} numberOfLines={1}>
                  {op.name}
                </Text>
                {op.recommended ? (
                  <View style={[styles.reco, { backgroundColor: alpha.success10 }]}>
                    <Text style={[type.labelSm, { color: palette.success }]}>Recommandé</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[type.bodySm, { color: palette.textTertiary }]} numberOfLines={1}>
                {op.sub}
              </Text>
            </View>
            {/* Slot 3 : radio */}
            <View style={[styles.radio, active ? styles.radioOn : styles.radioOff]}>
              {active ? <Icon name="check" size={14} color={palette.onPrimaryContainer} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, alignSelf: 'stretch' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: palette.surfaceContainer,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  cardActive: {
    borderColor: alpha.primary40,
    backgroundColor: alpha.primary8,
  },
  brand: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reco: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: palette.primaryContainer },
  radioOff: { backgroundColor: palette.surfaceContainerHigh, borderWidth: 1, borderColor: palette.surfaceContainerHighest },
});
