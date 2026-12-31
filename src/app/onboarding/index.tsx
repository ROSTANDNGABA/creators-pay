/**
 * onboarding — 3 slides de présentation (textes d'origine VERBATIM).
 * Fin : markOnboardingDone() (export de AuthContext : kvStorage + store) puis
 * WELCOME (racine '/') — plus directement le login.
 * Pastille icône 64px (alpha.primary12), dots 24px actif violet / 8px inactif.
 */
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthBrand } from '@/components/auth/AuthBrand';
import { Button, Card, Icon, Screen } from '@/components/ui';
import { markOnboardingDone } from '@/context/AuthContext';
import { alpha, palette, type } from '@/theme';

const SLIDES = [
  {
    icon: 'favorite',
    title: 'Soutenez les créateurs que vous aimez',
    body: 'Abonnez-vous à vos créateurs préférés et débloquez leurs contenus exclusifs.',
  },
  {
    icon: 'payments',
    title: 'Payez avec Mobile Money',
    body: 'MTN MoMo ou Orange Money, en francs CFA. Votre abonnement s’active dès la confirmation du paiement.',
  },
  {
    icon: 'trending_up',
    title: 'Les créateurs sont payés directement',
    body: 'Chaque créateur suit ses revenus et demande ses retraits depuis l’application.',
  },
] as const;

export default function Onboarding() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const last = i === SLIDES.length - 1;
  const slide = SLIDES[i];

  async function finish() {
    await markOnboardingDone();
    router.replace('/');
  }

  return (
    <Screen scroll={false} glow="top" contentStyle={styles.content}>
      <AuthBrand />

      <View style={styles.slideWrap}>
        <Card
          level="default"
          radiusSize="cardLg"
          glow="primary"
          padding={28}
          style={styles.slideCard}
        >
          <View style={styles.iconPill}>
            <Icon name={slide.icon} size={32} color={palette.primary} />
          </View>
          <Text style={styles.slideTitle} accessibilityRole="header">
            {slide.title}
          </Text>
          <Text style={styles.slideBody}>{slide.body}</Text>
        </Card>
      </View>

      <View style={styles.footer}>
        <View style={styles.dots} accessibilityLabel={`Étape ${i + 1} sur ${SLIDES.length}`}>
          {SLIDES.map((_, k) => (
            <View key={k} style={k === i ? styles.dotActive : styles.dot} />
          ))}
        </View>

        <Button
          label={last ? 'Commencer' : 'Suivant'}
          icon="arrow_forward"
          variant="primary"
          full
          onPress={last ? finish : () => setI(i + 1)}
        />
        {!last ? (
          <Button label="Passer" variant="ghost" size="md" full onPress={finish} />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  slideWrap: { flex: 1, justifyContent: 'center' },
  slideCard: { gap: 12, alignItems: 'center' },
  iconPill: {
    width: 64,
    height: 64,
    borderRadius: 9999,
    backgroundColor: alpha.primary12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideTitle: { ...type.headlineMd, color: palette.textPrimary, textAlign: 'center' },
  slideBody: { ...type.bodyLg, color: palette.textTertiary, textAlign: 'center' },
  footer: { gap: 10, paddingBottom: 12 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dotActive: { height: 8, width: 24, borderRadius: 4, backgroundColor: palette.primaryContainer },
  dot: { height: 8, width: 8, borderRadius: 4, backgroundColor: palette.surfaceContainerHighest },
});
