export type CategoryId =
  'cafeteria' | 'restaurante' | 'farmacia' | 'gasolinera' | 'supermercado' | 'banco';

export type Coordinates = { latitude: number; longitude: number };

export type Place = {
  id: string;
  source: 'google';
  googlePlaceId: string;
  googleMapsUri?: string;
  attributions?: { provider: string; providerUri?: string }[];
  name: string;
  categoryId: CategoryId;
  description: string;
  address: string;
  coordinates: Coordinates;
  ratingAvg: number;
  reviewCount: number;
  tags: string[];
  review: { author: string; rating: number; comment: string } | null;
  communityRating?: { average: number; count: number };
};

export type RankedPlace = Place & { distanceKm: number };
export type SortOrder = 'recommended' | 'distance' | 'rating';

export type PlaceFilters = {
  category?: CategoryId;
  query?: string;
  sort?: SortOrder;
};
