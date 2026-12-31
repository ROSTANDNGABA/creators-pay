/**
 * profil — route historique → onglet profil (l'implémentation réelle vit
 * désormais dans app/(tabs)/profile.tsx).
 */
import { Redirect } from 'expo-router';

export default function Profil() {
  return <Redirect href="/(tabs)/profile" />;
}
