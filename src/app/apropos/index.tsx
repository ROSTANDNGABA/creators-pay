/**
 * apropos — route française historique → about (contenu identique, un seul
 * endroit à maintenir).
 */
import { Redirect } from 'expo-router';

export default function Apropos() {
  return <Redirect href="/about" />;
}
