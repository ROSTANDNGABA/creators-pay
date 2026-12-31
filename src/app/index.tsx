/**
 * app/index.tsx — WELCOME (route racine `/`) — design « hero collage » clair.
 * Source de design : maquette GoMart fournie par le client (mosaïque d'images
 * inclinée sur fond blanc, titre centré 2 lignes, bouton pilule noir).
 * Transposé CREATORS PAY : tuiles univers créateur (vidéo, caméra, micro,
 * casque, paiement Mobile Money, revenus).
 *
 * v1.0.5 — deux VRAIS boutons pleine largeur (56 px, pilules noires
 * #111 à textes blancs) : « Commencer » et « Se connecter », impossibles à
 * manquer, comme le « Next » de la maquette GoMart. Collage en hauteur
 * flexible : la zone texte + boutons ne peut plus déborder hors écran.
 * v1.0.6 — fix WEB (Safari iOS, localhost) : la racine RN Web est dimension-
 * née sur le « grand » viewport (barres du navigateur repliées) alors que la
 * zone VISIBLE est plus petite — les deux boutons tombaient SOUS la ligne de
 * flottaison (« toujours invisibles » en navigateur). L'écran est désormais
 * plafonné à la hauteur réellement signalée par la fenêtre (maxHeight,
 * no-op en natif) et enveloppé d'un ScrollView de dernier recours. Tuiles
 * plafonnées à 160 px (desktop).
 * v1.0.8 — FLUX : « Suivant » (CTA principal, comme le « Next » de la
 * maquette GoMart) mène désormais à la CONNEXION d'abord — l'inscription
 * se fait ensuite depuis l'écran de connexion (« Créer un compte »), ou via
 * depuis le welcome : un seul bouton conserve la composition de la maquette.
 * v1.0.7 — HAUTEURS EXPLICITES : plus AUCUNE hauteur en flex/pourcentage qui
 * dépende du conteneur racine (c'est lui qui ment sur le web). Le collage
 * reçoit une hauteur en PIXELS dérivée de la fenêtre réelle (≤ 42 % du
 * visible, plafonné 340 px) ; texte + boutons suivent. Marque « v1.0.7 »
 * affichée sous les boutons : si elle est absente de ton écran, ton
 * navigateur tourne sur l'ANCIEN build (cache) — recharger à froid.
 *
 * Pourquoi ici ? Ce fichier est la première route affichée au lancement :
 * l'utilisateur NON connecté voit directement le welcome (plus jamais une
 * redirection immédiate vers le login). Branches :
 *   - session active            → Redirect /(tabs)
 *   - onboarding jamais terminé → Redirect /onboarding (premier lancement)
 *   - sinon                     → écran welcome ci-dessous
 *
 * Auto-contenu : polices chargées dans app/_layout.tsx (Manrope_700Bold,
 * Inter_400/600), react-native-svg (déjà utilisé par BarChart), aucune
 * dépendance au thème. StatusBar sombre locale (fond clair).
 */
import { Redirect, router } from 'expo-router';
import React from 'react';
import {
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useSessionStore } from '../store/session';
import { palette } from '@/theme';

const SCREEN_W = Dimensions.get('window').width;
// Tuile plafonnée à 160 px : sur navigateur desktop la fenêtre est large et
// 0.38×largeur donnerait des tuiles géantes ; sur mobile (390 px → 148) inchangé.
const TILE = Math.min(Math.round(SCREEN_W * 0.38), 160);
const GAP = 10;
const FADE_H = 110;

// Mosaïque 3×3 : 6 visuels créateur + 3 répétitions (la maquette répète ses
// produits). Le téléphone-vidéo (héros) au centre exact.
const tilePhone = require('../assets/welcome/tile_phone.jpg');
const tileCamera = require('../assets/welcome/tile_camera.jpg');
const tileMic = require('../assets/welcome/tile_microphone.jpg');
const tileHeadphones = require('../assets/welcome/tile_headphones.jpg');
const tilePayment = require('../assets/welcome/tile_payment.jpg');
const tileCoins = require('../assets/welcome/tile_coins.jpg');

const TILES = [
  tileCamera, tileHeadphones, tileMic,
  tileCoins, tilePhone, tilePayment,
  tileMic, tileCamera, tileHeadphones,
];

export default function Welcome() {
  const session = useSessionStore((s) => s.session);
  const onboardingDone = useSessionStore((s) => s.onboardingDone);
  // Hauteur de fenêtre réellement signalée — hook AVANT tout retour conditionnel.
  const { height: winH } = useWindowDimensions();
  // Hauteur du collage EN PIXELS (v1.0.7) : ne dépend d'aucun conteneur parent.
  // ~42 % de la fenêtre visible, plafonné 340 px (desktop). Sur 660 px visibles
  // → 277 px de collage + texte + 2 boutons = tout tient dans la zone visible.
  const COLLAGE_H = Math.min(Math.round(winH * 0.42), 340);

  if (session) return <Redirect href="/(tabs)" />;
  if (!onboardingDone) return <Redirect href="/onboarding" />;

  return (
    <SafeAreaView style={[styles.safe, { height: winH, maxHeight: winH }]} edges={['bottom']}>
      <StatusBar style="dark" />
      {/* Filet web : sous Safari iOS, la racine de l'app est dimensionnée sur
          le « grand » viewport (barres repliées) alors que la zone visible est
          plus petite — sans plafond, les boutons tombaient sous la ligne de
          flottaison. maxHeight = hauteur visible ; no-op en natif. Le
          ScrollView reste un dernier recours si l'écran est minuscule. */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}
      >

      {/* ── Collage : mosaïque inclinée, hauteur EXPLICITE en px ─────── */}
      <View style={[styles.collageZone, { height: COLLAGE_H }]}>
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

      </ScrollView>
      {/* Pied de page hors du ScrollView : sa place est réservée par le layout. */}
      <View style={styles.ctaZone}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Suivant, se connecter"
          onPress={() => router.push('/(auth)/login')}
          style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
        >
          <Text style={styles.ctaText}>Suivant</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.lightWhite },
  flex: { flex: 1, backgroundColor: palette.lightWhite },
  scrollContent: { flexGrow: 1, backgroundColor: palette.lightWhite },

  // Collage — hauteur EXPLICITE injectée en style inline (COLLAGE_H) : aucun
  // flex/pourcentage qui dépende du conteneur racine (source du bug web).
  collageZone: {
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

  // Texte — zone flex centrée sous le collage.
  textZone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 14,
  },
  title: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 36,
    lineHeight: 44,
    letterSpacing: -0.72,
    color: palette.lightTitle,
    textAlign: 'center',
  },
  sub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
    color: palette.lightMutedStrong,
    textAlign: 'center',
    maxWidth: 300,
  },

  // Footer dans le flux : il ne dépend ni d'un Link ni du positionnement absolu.
  ctaZone: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    backgroundColor: palette.lightWhite,
  },
  cta: {
    height: 56,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: palette.lightAction,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPressed: { opacity: 0.88 },
  ctaText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0.2,
    color: palette.lightWhite,
  },
});
