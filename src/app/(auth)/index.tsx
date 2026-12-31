
import { Link } from 'expo-router';
import React from 'react';
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { palette, type } from '@/theme';

const SCREEN_W = Dimensions.get('window').width;
const TILE = Math.round(SCREEN_W * 0.38);
const GAP = 10;
const FADE_H = 110;


const tilePhone = require('../../assets/welcome/tile_phone.jpg');
const tileCamera = require('../../assets/welcome/tile_camera.jpg');
const tileMic = require('../../assets/welcome/tile_microphone.jpg');
const tileHeadphones = require('../../assets/welcome/tile_headphones.jpg');
const tilePayment = require('../../assets/welcome/tile_payment.jpg');
const tileCoins = require('../../assets/welcome/tile_coins.jpg');

const TILES = [
  tileCamera, tileHeadphones, tileMic,
  tileCoins, tilePhone, tilePayment,
  tileMic, tileCamera, tileHeadphones,
];

export default function Welcome() {
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <StatusBar style="dark" />

      {/* ── Collage : mosaïque inclinée, rognée par les bords ─────────── */}
      <View style={styles.collageZone}>
        <View style={styles.grid}>
          {TILES.map((src, i) => (
            <Image key={i} source={src} style={styles.tile} />
          ))}
        </View>
        {/* Fondu vers le blanc sur le bas du collage (LinearGradient SVG) */}
        <Svg style={styles.fade} pointerEvents="none">
          <Defs>
            <LinearGradient id="welcomeFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={palette.lightWhite} stopOpacity="0" />
              <Stop offset="1" stopColor={palette.lightWhite} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#welcomeFade)" />
        </Svg>
      </View>

      {/* ── Titre + promesse ───────────────────────────────────────────── */}
      <View style={styles.textZone}>
        <Text style={styles.title}>Bienvenue sur{'\n'}Creators Pay</Text>
        <Text style={styles.sub}>
          La plateforme qui transforme vos vidéos YouTube en revenus, avec des
          paiements Mobile Money simples et sécurisés.
        </Text>
      </View>

      {/* ── CTA ────────────────────────────────────────────────────────── */}
      <View style={styles.ctaZone}>
        <Link href="/(auth)/register" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Commencer"
            style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
          >
            <Text style={styles.ctaText}>Commencer</Text>
          </Pressable>
        </Link>
        <Link href="/(auth)/login" asChild>
          <Text style={styles.loginLink}>J&apos;ai déjà un compte · Se connecter</Text>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.lightWhite },

  // Collage — 55 % supérieurs, débordant sous la barre de statut.
  collageZone: {
    height: '55%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.lightWhite,
  },
  grid: {
    width: TILE * 3 + GAP * 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    transform: [{ rotate: '-16deg' }],
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: 12,
    backgroundColor: palette.lightTile,
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: FADE_H,
  },

  // Texte — titre à ~60 % de hauteur (zone flex centrée sous le collage).
  textZone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 14,
  },
  title: { ...type.displayMobile, color: palette.lightTitle, textAlign: 'center' },
  sub: { ...type.bodyMd, color: palette.lightMutedStrong, textAlign: 'center', maxWidth: 300 },

  // CTA — pilule noire plein-largeur, à ~10 % du bas (safe area gérée).
  ctaZone: { paddingHorizontal: 20, paddingBottom: 12, gap: 18 },
  cta: {
    height: 56,
    width: '90%',
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: palette.lightBlack,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPressed: { opacity: 0.88 },
  ctaText: {
    fontFamily: type.labelLg.fontFamily,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0.2,
    color: palette.lightWhite,
  },
  loginLink: { ...type.bodyMd, color: palette.lightMuted, textAlign: 'center', alignSelf: 'center' },
});
