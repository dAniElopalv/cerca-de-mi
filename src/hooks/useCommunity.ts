import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAccount } from '@/auth/AccountProvider';
import { useCommunityClient, type CommunityClient } from '@/services/supabase';
import {
  ensureProfile,
  getOwnReview,
  listReviews,
  ratingStats,
  reviewPageSize,
} from '@/services/community.service';

export function requireCommunity(client: CommunityClient | null) {
  if (!client) throw new Error('La conexión con la comunidad todavía no está configurada.');
  return client;
}

export function useProfile() {
  const { user } = useAccount();
  const client = useCommunityClient();
  const query = useQuery({
    queryKey: ['community', 'profile', user?.id],
    queryFn: () => {
      if (!user) throw new Error('Inicia sesión para abrir tu perfil.');
      return ensureProfile(requireCommunity(client), user.id, user.name);
    },
    enabled: !!user && !!client,
    retry: false,
    staleTime: 60000,
  });
  return { ...query, configured: !!client };
}

export function useCommunityReviews(placeId: string) {
  const { user } = useAccount();
  const client = useCommunityClient();
  const cache = useQueryClient();
  const feed = useInfiniteQuery({
    queryKey: ['community', 'reviews', placeId],
    queryFn: ({ pageParam, signal }) =>
      listReviews(requireCommunity(client), placeId, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === reviewPageSize ? pages.length : undefined),
    enabled: !!client,
    retry: false,
    staleTime: 30000,
  });
  const own = useQuery({
    queryKey: ['community', 'own-review', placeId, user?.id],
    queryFn: ({ signal }) => getOwnReview(requireCommunity(client), placeId, user!.id, signal),
    enabled: !!client && !!user,
    retry: false,
    staleTime: 30000,
  });
  const stats = useQuery({
    queryKey: ['community', 'ratings', placeId],
    queryFn: ({ signal }) => ratingStats(requireCommunity(client), [placeId], signal),
    enabled: !!client,
    retry: false,
    staleTime: 30000,
  });
  async function refresh() {
    await cache.invalidateQueries({ queryKey: ['community'] });
  }
  return { client, feed, own, stats, refresh };
}
