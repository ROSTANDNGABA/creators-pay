import { supabase } from './supabase';

export async function testSupabaseConnection() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .limit(1);

  if (error) {
    console.error('Erreur Supabase :', error.message);
    return false;
  }

  console.log('Connexion Supabase réussie !', data);
  return true;
}