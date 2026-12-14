import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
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
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG },
  );
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error('Connexion requise.');

  const blob = await (await fetch(compressed.uri)).blob();
  if (blob.size > 2_000_000) throw new Error('Image trop lourde (2 Mo maximum après compression).');
  const path = `${u.user.id}/${Date.now()}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw new Error('Envoi de l’image impossible. Réessayez.');
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
