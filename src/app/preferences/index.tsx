import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { colors } from '@/theme';

export default function PreferencesScreen() {
  const [paymentNotifications, setPaymentNotifications] = useState(true);
  const [newContentAlerts, setNewContentAlerts] = useState(true);
  const [autoPlayVideos, setAutoPlayVideos] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Préférences de l’application</Text>

      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.label}>Notifications de paiement</Text>
          <Text style={styles.hint}>Confirmations et expiration d’abonnement</Text>
        </View>
        <Switch
          value={paymentNotifications}
          onValueChange={setPaymentNotifications}
          trackColor={{ true: colors.primary, false: colors.border }}
          thumbColor={paymentNotifications ? colors.primary : colors.bg}
        />
      </View>

      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.label}>Nouveaux contenus</Text>
          <Text style={styles.hint}>Alertes lors des publications de vos créateurs</Text>
        </View>
        <Switch
          value={newContentAlerts}
          onValueChange={setNewContentAlerts}
          trackColor={{ true: colors.primary, false: colors.border }}
          thumbColor={newContentAlerts ? colors.primary : colors.bg}
        />
      </View>

      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.label}>Lecture automatique</Text>
          <Text style={styles.hint}>Lancer la vidéo dès l’ouverture du lecteur</Text>
        </View>
        <Switch
          value={autoPlayVideos}
          onValueChange={setAutoPlayVideos}
          trackColor={{ true: colors.primary, false: colors.border }}
          thumbColor={autoPlayVideos ? colors.primary : colors.bg}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    gap: 12,
  },
  rowText: {
    flex: 1,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  hint: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
});
