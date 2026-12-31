/**
 * Switch — violet plein ON, surface highest OFF (MCI 11×6, 24px).
 */
import React from 'react';
import { Switch as RNSwitch, SwitchProps } from 'react-native';
import { palette } from '../../theme';

export function Switch(props: SwitchProps) {
  return (
    <RNSwitch
      trackColor={{ false: palette.surfaceContainerHighest, true: palette.primaryContainer }}
      thumbColor={palette.lightWhite}
      ios_backgroundColor={palette.surfaceContainerHighest}
      {...props}
    />
  );
}
