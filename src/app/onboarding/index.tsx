import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Screen } from '@/components/ui';
import { markOnboardingDone } from '@/context/AuthContext';
import { colors, typography } from '@/theme';

const SLIDES = [
  { title: 'Soutenez les créateurs que vous aimez', body: 'Abonnez-vous à vos créateurs préférés et débloquez leurs contenus exclusifs.' },
  { title: 'Payez avec Mobile Money', body: 'MTN MoMo ou Orange Money, en francs CFA. Votre abonnement s’active dès la confirmation du paiement.' },
  { title: 'Les créateurs sont payés directement', body: 'Chaque créateur suit ses revenus et demande ses retraits depuis l’application.' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const last = i === SLIDES.length - 1;
  const slide = SLIDES[i];

  async function finish() {
    await markOnboardingDone();
    router.replace('/(auth)/login');
  }

  return (
    <Screen scroll={false} style={{ justifyContent: 'space-between' }}>
      <Text style={[typography.label, { color: colors.primary, letterSpacing: 2 }]}>CREATORS PAY</Text>
      <Card style={{ gap: 12, padding: 28 }}>
        <Text accessibilityRole="header" style={typography.h1}>{slide.title}</Text>
        <Text style={typography.muted}>{slide.body}</Text>
      </Card>
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }} accessibilityLabel={`Étape ${i + 1} sur ${SLIDES.length}`}>
          {SLIDES.map((_, k) => (
            <View key={k} style={{ height: 8, width: k === i ? 24 : 8, borderRadius: 4, backgroundColor: k === i ? colors.primary : colors.border }} />
          ))}
        </View>
        <Button label={last ? 'Commencer' : 'Suivant'} onPress={last ? finish : () => setI(i + 1)} />
        {!last ? <Button label="Passer" variant="secondary" onPress={finish} /> : null}
      </View>
    </Screen>
  );
}
