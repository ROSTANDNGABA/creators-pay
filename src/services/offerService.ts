import type { Offer, OfferStatus } from '../types/database';
import { supabase } from './supabase';

export async function getCreatorOffers(
  creatorId: string,
  activeOnly = false
): Promise<Offer[]> {
  let query = supabase
    .from('offers')
    .select('*')
    .eq('creator_id', creatorId)
    .order('price_xaf', { ascending: true });

  if (activeOnly) {
    query = query.eq('status', 'active');
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Offer[];
}

export async function getOfferById(offerId: string): Promise<Offer | null> {
  const { data, error } = await supabase
    .from('offers')
    .select('*, creators(id, username, profiles!creators_user_id_fkey(display_name, avatar_url))')
    .eq('id', offerId)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as Offer | null;
}

export async function createCreatorOffer(
  creatorId: string,
  payload: {
    name: string;
    description: string;
    priceXaf: number;
    durationDays: number;
    contentIds: string[];
    activateNow: boolean;
  }
): Promise<Offer> {
  const { data: offer, error: insertError } = await supabase
    .from('offers')
    .insert({
      creator_id: creatorId,
      name: payload.name.trim(),
      description: payload.description.trim() || null,
      price_xaf: payload.priceXaf,
      duration_days: payload.durationDays,
      status: 'draft',
    })
    .select('*')
    .single();

  if (insertError || !offer) {
    throw insertError ?? new Error("Impossible de créer l'offre.");
  }

  if (payload.contentIds.length > 0) {
    const rows = payload.contentIds.map((contentId) => ({
      offer_id: offer.id,
      content_id: contentId,
    }));
    const { error: linkError } = await supabase
      .from('offer_contents')
      .insert(rows);

    if (linkError) throw linkError;
  }

  if (payload.activateNow) {
    return updateOfferStatus(offer.id, 'active');
  }

  return offer as Offer;
}

export async function updateOfferStatus(
  offerId: string,
  status: OfferStatus
): Promise<Offer> {
  const { data, error } = await supabase
    .from('offers')
    .update({ status })
    .eq('id', offerId)
    .select('*')
    .single();

  if (error) throw error;
  return data as Offer;
}
