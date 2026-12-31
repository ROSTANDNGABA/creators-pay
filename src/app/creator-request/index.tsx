/**
 * creator-request — route historique → become-creator (l'implémentation vit
 * désormais dans /become-creator avec les hooks react-query du domaine).
 */
import { Redirect } from 'expo-router';

export default function CreatorRequest() {
  return <Redirect href="/become-creator" />;
}
