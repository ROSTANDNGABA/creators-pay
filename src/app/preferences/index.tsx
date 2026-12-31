/**
 * preferences — Préférences de l'application (reprise de l'original, auto-améliorée).
 * Mêmes 3 réglages (notifications de paiement, alertes contenus, autoplay),
 * mais désormais PERSISTÉS localement via kvStorage (SecureStore / localStorage).
 * Persistance locale appareil — aucune table « preferences » côté Supabase.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppHeader, Card, Icon, MenuRow, Screen, Skeleton, Switch } from '@/components/ui';
import { kvStorage } from '@/services/supabase';
import { palette, type } from '@/theme';

type PrefKey =
  | 'cp_pref_payment_notifications'
  | 'cp_pref_new_content_alerts'
  | 'cp_pref_autoplay_videos';

interface PrefDef {
  key: PrefKey;
  icon: string;
  label: string;
  sub: string;
  def: boolean;
}

const PREFS: PrefDef[] = [
  {
    key: 'cp_pref_payment_notifications',
    icon: 'payments',
    label: 'Notifications de paiement',
    sub: "Confirmations et expiration d'abonnement",
    def: true,
  },
  {
    key: 'cp_pref_new_content_alerts',
    icon: 'notifications_active',
    label: 'Alertes nouveaux contenus',
    sub: 'Alertes lors des publications de vos créateurs',
    def: true,
  },
  {
    key: 'cp_pref_autoplay_videos',
    icon: 'play_circle',
    label: 'Lecture automatique des vidéos',
    sub: "Lancer la vidéo dès l'ouverture du lecteur",
    def: false,
  },
];

const DEFAULTS = Object.fromEntries(PREFS.map((p) => [p.key, p.def])) as Record<PrefKey, boolean>;

export default function Preferences() {
  const router = useRouter();
  const [values, setValues] = useState<Record<PrefKey, boolean>>(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);

  // Au montage : lecture des 3 clés (persistance locale appareil uniquement).
  useEffect(() => {
    let mounted = true;
    (async () => {
      const entries = await Promise.all(
        PREFS.map(async (p) => {
          const stored = await kvStorage.getItem(p.key);
          return [p.key, stored === null ? p.def : stored === 'true'] as const;
        }),
      );
      if (!mounted) return;
      setValues(Object.fromEntries(entries) as Record<PrefKey, boolean>);
      setHydrated(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  function setValue(pref: PrefDef, next: boolean) {
    setValues((prev) => ({ ...prev, [pref.key]: next }));
    void kvStorage.setItem(pref.key, String(next));
  }

  return (
    <Screen scroll contentStyle={styles.content}>
      <AppHeader title="Préférences" showBack onBack={() => router.back()} />

      {!hydrated ? (
        <Card padding={4}>
          <View style={styles.rowsSkeleton}>
            <Skeleton height={56} />
            <Skeleton height={56} />
            <Skeleton height={56} />
          </View>
        </Card>
      ) : (
        <Card padding={4}>
          <View style={styles.rows}>
            {PREFS.map((pref) => (
              <MenuRow
                key={pref.key}
                icon={pref.icon}
                label={pref.label}
                sub={pref.sub}
                trailing={
                  <Switch value={values[pref.key]} onValueChange={(v) => setValue(pref, v)} />
                }
              />
            ))}
          </View>
        </Card>
      )}

      {/* Info : réglages liés à l'appareil (persistance locale, pas de table Supabase) */}
      <Card level="low" padding={12}>
        <View style={styles.infoRow}>
          <Icon name="devices_fold" size={18} color={palette.textTertiary} />
          <Text style={styles.infoText}>Ces réglages s&apos;appliquent sur cet appareil uniquement.</Text>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  rows: { gap: 2 },
  rowsSkeleton: { gap: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { ...type.bodySm, color: palette.textTertiary, flex: 1 },
});
