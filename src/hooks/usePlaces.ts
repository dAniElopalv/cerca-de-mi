import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { rankPlaces } from '@/services/places.service';
import { searchLivePlaces } from '@/services/live-places.service';
import { livePlacesConfigured } from '@/config/env';
import { useLocation } from './useLocation';
import type { PlaceFilters } from '@/types/place';
import { useCommunityClient } from '@/services/supabase';
import { ratingStats } from '@/services/community.service';
import { requireCommunity } from './useCommunity';

export function usePlaces(filters: PlaceFilters) {
  const { coordinates } = useLocation();
  const client = useQueryClient();
  const community = useCommunityClient();
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const result = useQuery({
    queryKey: ['live-places', coordinates, filters.category],
    queryFn: async ({ signal }) => {
      if (!coordinates) throw new Error('Comparte tu ubicación para buscar cerca.');
      const places = await searchLivePlaces(coordinates, filters.category, signal);
      places.forEach((place) => client.setQueryData(['google-place', place.id], place));
      return places;
    },
    enabled: livePlacesConfigured && !!coordinates && focused,
    staleTime: 60000,
    gcTime: 300000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const placeIds = (result.data ?? []).map((place) => place.googlePlaceId);
  const ratings = useQuery({
    queryKey: ['community', 'place-ratings', placeIds],
    queryFn: ({ signal }) => ratingStats(requireCommunity(community), placeIds, signal),
    enabled: !!community && focused && placeIds.length > 0 && !!coordinates,
    staleTime: 30000,
    gcTime: 300000,
    retry: false,
  });
  const withCommunity = (result.data ?? []).map((place) => {
    const own = ratings.data?.find((row) => row.google_place_id === place.googlePlaceId);
    return {
      ...place,
      communityRating: own
        ? { average: Number(own.rating_avg), count: Number(own.review_count) }
        : undefined,
    };
  });
  return {
    ...result,
    communityError: ratings.error,
    refreshCommunity: ratings.refetch,
    data: coordinates ? rankPlaces(withCommunity, coordinates, filters) : [],
  };
}
