import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { palette } from '@/theme';

/** Le symbole Creators Pay, dessiné en vectoriel pour rester net sur chaque écran. */
export function BrandMark({ size = 38 }: { size?: number }) {
  return (
    <View
      accessibilityLabel="Logo Creators Pay"
      style={[styles.tile, { width: size, height: size, borderRadius: size * 0.27, padding: size * 0.09 }]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
        <Path
          d="M34 17 78 45c4 2.6 4 8.4 0 11L34 84c-4.3 2.8-10-.3-10-5.5v-56c0-5.2 5.7-8.3 10-5.5Z"
          stroke={palette.logoInk}
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <Path d="M13 38h43v35H13c-4 0-7-3-7-7V45c0-4 3-7 7-7Z" fill={palette.logoGreen} />
        <Path d="M18 45h32v20H18V45Z" fill={palette.logoPaper} />
        <Path d="M18 50c3 0 5-2 5-5m22 20c0-3 2-5 5-5" stroke={palette.logoGreen} strokeWidth="3" />
        <Rect x="29" y="52" width="8" height="8" rx="4" fill={palette.logoGreen} />
        <Path
          d="m47 37 13-12 9 8L87 14"
          stroke={palette.logoGreenBright}
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path d="m75 11 18-3-3 18" fill={palette.logoGreenBright} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: palette.logoPaper, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
});
