import type {
  Category,
  Content,
  ContentAccess,
  ContentStatus,
} from '../types/database';
import {
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
} from '../utils/youtube';
import { supabase } from './supabase';

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function getPublishedContents(params?: {
  categoryId?: string | null;
  search?: string;
  creatorId?: string;
}): Promise<Content[]> {
  let query = supabase
    .from('contents')
    .select(
      'id, creator_id, category_id, title, description, youtube_video_id, thumbnail_url, access_type, status, published_at, created_at, updated_at, creators(id, username, status, profiles!creators_user_id_fkey(display_name, avatar_url)), categories(id, name, slug)'
    )
    .eq('status', 'published')
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (params?.categoryId) {
    query = query.eq('category_id', params.categoryId);
  }
  if (params?.creatorId) {
    query = query.eq('creator_id', params.creatorId);
  }
  if (params?.search && params.search.trim()) {
    return searchContents({ query: params.search, categoryId: params.categoryId ?? null });
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as Content[];
}

type SearchRow = {
  id: string; title: string; description: string | null; thumbnail_url: string | null;
  access_type: ContentAccess; category_id: string | null; creator_id: string;
  creator_username: string; creator_display_name: string | null; creator_avatar_url: string | null; published_at: string | null;
};

/** Recherche plein texte + sous-chaîne côté SQL (caractères spéciaux échappés, pas d'injection de filtre). */
export async function searchContents(params: { query?: string; categoryId?: string | null; access?: ContentAccess | null; offset?: number }): Promise<Content[]> {
  const { data, error } = await supabase.rpc('search_contents', {
    p_query: params.query?.trim() || null,
    p_category_id: params.categoryId ?? null,
    p_access: params.access ?? null,
    p_limit: 20,
    p_offset: params.offset ?? 0,
  });
  if (error) throw error;
  return ((data ?? []) as SearchRow[]).map((r) => ({
    id: r.id, creator_id: r.creator_id, category_id: r.category_id, title: r.title, description: r.description,
    youtube_video_id: null, thumbnail_url: r.thumbnail_url, access_type: r.access_type, status: 'published',
    published_at: r.published_at, created_at: r.published_at ?? '', updated_at: r.published_at ?? '',
    creators: { id: r.creator_id, username: r.creator_username, status: 'approved', profiles: { display_name: r.creator_display_name, avatar_url: r.creator_avatar_url } },
  })) as unknown as Content[];
}

export async function getCreatorContents(creatorId: string): Promise<Content[]> {
  const { data, error } = await supabase
    .from('contents')
    .select(
      'id, creator_id, category_id, title, description, youtube_video_id, thumbnail_url, access_type, status, published_at, created_at, updated_at, categories(id, name, slug)'
    )
    .eq('creator_id', creatorId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as unknown as Content[];
}

export async function getContentById(contentId: string): Promise<Content | null> {
  const { data, error } = await supabase
    .from('contents')
    .select(
      'id, creator_id, category_id, title, description, youtube_video_id, thumbnail_url, access_type, status, published_at, created_at, updated_at, creators(id, username, status, profiles!creators_user_id_fkey(display_name, avatar_url)), categories(id, name, slug)'
    )
    .eq('id', contentId)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as Content | null;
}

export async function getAuthorizedContentSource(
  contentId: string
): Promise<{ youtube_url: string; youtube_video_id: string } | null> {
  const { data, error } = await supabase.rpc('get_content_source', {
    p_content_id: contentId,
  });

  if (error) throw error;
  if (!Array.isArray(data) || data.length === 0) return null;
  return data[0] as { youtube_url: string; youtube_video_id: string };
}

export async function createCreatorContent(
  creatorId: string,
  payload: {
    title: string;
    description: string;
    youtubeUrl: string;
    categoryId: string | null;
    accessType: ContentAccess;
    publishNow: boolean;
    thumbnailUrl?: string | null;
  }
): Promise<Content> {
  const videoId = extractYouTubeVideoId(payload.youtubeUrl);
  if (!videoId) {
    throw new Error('URL YouTube invalide. Exemple attendu : https://youtu.be/...');
  }

  const thumbnailUrl = payload.thumbnailUrl ?? getYouTubeThumbnailUrl(videoId);

  // Insertion initiale en 'draft' pour respecter la politique RLS contents_creator_insert.
  const { data: inserted, error: insertError } = await supabase
    .from('contents')
    .insert({
      creator_id: creatorId,
      category_id: payload.categoryId,
      title: payload.title.trim(),
      description: payload.description.trim() || null,
      thumbnail_url: thumbnailUrl,
      access_type: payload.accessType,
      status: 'draft',
    })
    .select('*')
    .single();

  if (insertError || !inserted) {
    throw insertError ?? new Error('Impossible de créer le contenu.');
  }

  const { error: sourceError } = await supabase.from('content_sources').insert({
    content_id: inserted.id,
    youtube_url: payload.youtubeUrl.trim(),
  });

  if (sourceError) {
    await supabase.from('contents').delete().eq('id', inserted.id);
    throw sourceError;
  }

  if (payload.publishNow) {
    return updateContentStatus(inserted.id, 'published');
  }

  return inserted as Content;
}

export async function updateContentStatus(
  contentId: string,
  status: ContentStatus
): Promise<Content> {
  // published_at et updated_at sont posés par un trigger côté base.
  const updates: Record<string, unknown> = { status };

  const { data, error } = await supabase
    .from('contents')
    .update(updates)
    .eq('id', contentId)
    .select('*')
    .single();

  if (error) throw error;
  return data as Content;
}

export async function deleteCreatorContent(contentId: string): Promise<void> {
  const { error } = await supabase.from('contents').delete().eq('id', contentId);
  if (error) throw error;
}
