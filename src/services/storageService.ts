import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';

export type Bucket = 'avatars' | 'banners' | 'thumbnails';
const MAX_WIDTH: Record<Bucket, number> = { avatars: 512, banners: 1280, thumbnails: 1280 };

/** Ouvre la galerie, recadre/compresse l'image, l'envoie dans <bucket>/<uid>/ et retourne l'URL publique. */
export async function pickAndUploadImage(bucket: Bucket): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Autorisez l’accès aux photos pour choisir une image.');
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 1, aspect: bucket === 'avatars' ? [1, 1] : [16, 9] });
  if (res.canceled || !res.assets[0]) return null;

  const compressed = await ImageManipulator.manipulateAsync(
    res.assets[0].uri,
    [{ resize: { width: MAX_WIDTH[bucket] } }],
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true },
  );
  if (!compressed.base64) throw new Error('La conversion de l’image a échoué. Réessayez.');
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error('Connexion requise.');

  // Le Blob de fetch(file://...) est mal sérialisé par React Native avec
  // Supabase Storage (l'upload peut répondre 200 tout en enregistrant 14 octets).
  // Envoyer les octets décodés évite ce faux succès et conserve le vrai JPEG.
  const imageBytes = decode(compressed.base64);
  if (imageBytes.byteLength === 0) throw new Error('L’image est vide. Choisissez un autre fichier.');
  if (imageBytes.byteLength > 2_000_000) throw new Error('Image trop lourde (2 Mo maximum après compression).');
  const path = `${u.user.id}/${Date.now()}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, imageBytes, { contentType: 'image/jpeg', upsert: false });
  if (error) throw new Error(`Envoi de l’image impossible : ${error.message}`);
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
