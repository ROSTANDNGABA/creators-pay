/**
 * features/useContents — hooks react-query du domaine contenus
 * (catégories, recherche RPC, recommandations, contenus d'un créateur,
 * détail + source autorisée + offres du créateur).
 * queryKeys alignés sur l'existant : ['categories'], ['search', …],
 * ['recommendations'], ['creator-contents', id], ['content', id].
 */
import { useQuery } from '@tanstack/react-query';

import {
  getCategories,
  getContentById,
  getCreatorContents,
  getPublishedContents,
  getAuthorizedContentSource,
  searchContents,
} from '@/services/contentService';
import { getCreatorOffers } from '@/services/offerService';
import type { Content, Offer } from '@/types/database';

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: () => getCategories() });
}

export interface SearchParams {
  query?: string;
  categoryId?: string | null;
  access?: 'free' | 'paid' | null;
}

export function useSearchContents(params: SearchParams) {
  const { query, categoryId, access } = params;
  return useQuery({
    queryKey: ['search', query ?? '', categoryId ?? '', access ?? ''],
    queryFn: () => searchContents({ query, categoryId: categoryId ?? undefined, access: access ?? undefined }),
  });
}

/** « Contenus populaires » de l'accueil — RPC search_contents sans filtre. */
export function useRecommendations() {
  return useQuery({ queryKey: ['recommendations'], queryFn: () => searchContents({}) });
}

export function useCreatorContents(creatorId?: string) {
  return useQuery({
    queryKey: ['creator-contents', creatorId ?? ''],
    queryFn: () => getCreatorContents(creatorId as string),
    enabled: !!creatorId,
  });
}

export function usePublishedContents(params: { categoryId?: string; creatorId?: string } = {}) {
  const { categoryId, creatorId } = params;
  return useQuery({
    queryKey: ['published-contents', categoryId ?? '', creatorId ?? ''],
    queryFn: () => getPublishedContents({ categoryId, creatorId }),
  });
}

export interface ContentDetail {
  content: Content;
  source: { youtube_url: string; youtube_video_id: string } | null;
  offers: Offer[];
}

/** Détail d'un contenu : contenu + source autorisée (RPC get_content_source) + offres actives du créateur. */
export function useContent(contentId?: string) {
  return useQuery({
    queryKey: ['content', contentId ?? ''],
    queryFn: async (): Promise<ContentDetail | null> => {
      const content = await getContentById(contentId as string);
      if (!content) return null;
      const [source, offers] = await Promise.all([
        getAuthorizedContentSource(content.id),
        getCreatorOffers(content.creator_id, true),
      ]);
      return { content, source, offers };
    },
    enabled: !!contentId,
  });
}
