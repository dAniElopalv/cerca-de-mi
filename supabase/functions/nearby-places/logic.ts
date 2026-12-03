export const categoryTypes = {
  cafeteria: 'cafe',
  restaurante: 'restaurant',
  farmacia: 'pharmacy',
  gasolinera: 'gas_station',
  supermercado: 'supermarket',
  banco: 'bank',
} as const;

type Category = keyof typeof categoryTypes;
type NearbyRequest = {
  action: 'nearby';
  latitude: number;
  longitude: number;
  radius: number;
  category?: Category;
};
type DetailsRequest = { action: 'details'; placeId: string };
type StatusRequest = { action: 'status' };
export type PlacesRequest = NearbyRequest | DetailsRequest | StatusRequest;

export function parseRequest(input: unknown): PlacesRequest {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('INVALID_REQUEST');
  const data = input as Record<string, unknown>;
  if (data.action === 'status') return { action: 'status' };
  if (data.action === 'details') {
    if (typeof data.placeId !== 'string' || !/^[A-Za-z0-9_-]{1,255}$/.test(data.placeId))
      throw new Error('INVALID_PLACE_ID');
    return { action: 'details', placeId: data.placeId };
  }
  if (data.action !== 'nearby') throw new Error('INVALID_ACTION');
  const { latitude, longitude, radius = 2000, category } = data;
  if (
    typeof latitude !== 'number' ||
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180 ||
    typeof radius !== 'number' ||
    !Number.isFinite(radius) ||
    radius < 100 ||
    radius > 10000
  ) {
    throw new Error('INVALID_LOCATION');
  }
  if (
    category !== undefined &&
    (typeof category !== 'string' || !Object.hasOwn(categoryTypes, category))
  )
    throw new Error('INVALID_CATEGORY');
  return {
    action: 'nearby',
    latitude,
    longitude,
    radius,
    category: category as Category | undefined,
  };
}

export function buildNearbyBody(request: NearbyRequest) {
  return {
    includedTypes: request.category
      ? [categoryTypes[request.category]]
      : Object.values(categoryTypes),
    maxResultCount: 20,
    rankPreference: 'DISTANCE',
    languageCode: 'es',
    locationRestriction: {
      circle: {
        center: { latitude: request.latitude, longitude: request.longitude },
        radius: request.radius,
      },
    },
  };
}

export const placeFields = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'rating',
  'userRatingCount',
  'googleMapsUri',
  'types',
  'primaryTypeDisplayName',
  'attributions',
  'businessStatus',
];

function categoryOf(types: unknown, requested?: Category): Category {
  if (requested) return requested;
  const googleTypes = Array.isArray(types) ? types : [];
  return (Object.entries(categoryTypes).find(([, type]) => googleTypes.includes(type))?.[0] ??
    'restaurante') as Category;
}

function validHttpUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

export function normalizeGooglePlace(raw: Record<string, unknown>, requested?: Category) {
  const location = raw.location as Record<string, unknown> | undefined;
  const displayName = raw.displayName as { text?: unknown } | undefined;
  const primaryType = raw.primaryTypeDisplayName as { text?: unknown } | undefined;
  if (
    typeof raw.id !== 'string' ||
    !/^[A-Za-z0-9_-]{1,255}$/.test(raw.id) ||
    typeof displayName?.text !== 'string' ||
    typeof location?.latitude !== 'number' ||
    !Number.isFinite(location.latitude) ||
    Math.abs(location.latitude) > 90 ||
    typeof location.longitude !== 'number' ||
    !Number.isFinite(location.longitude) ||
    Math.abs(location.longitude) > 180 ||
    raw.businessStatus === 'CLOSED_PERMANENTLY'
  )
    return null;
  const count =
    typeof raw.userRatingCount === 'number' &&
    Number.isInteger(raw.userRatingCount) &&
    raw.userRatingCount >= 0
      ? raw.userRatingCount
      : 0;
  const rating =
    typeof raw.rating === 'number' &&
    Number.isFinite(raw.rating) &&
    raw.rating >= 0 &&
    raw.rating <= 5
      ? raw.rating
      : 0;
  const attributions = Array.isArray(raw.attributions)
    ? raw.attributions
        .filter(
          (item): item is { provider: string; providerUri?: string } =>
            !!item && typeof item === 'object' && typeof item.provider === 'string',
        )
        .map((item) => ({ provider: item.provider, providerUri: validHttpUrl(item.providerUri) }))
    : [];
  return {
    id: `google:${raw.id}`,
    googlePlaceId: raw.id,
    source: 'google' as const,
    name: displayName.text,
    categoryId: categoryOf(raw.types, requested),
    description:
      typeof primaryType?.text === 'string'
        ? primaryType.text
        : 'Información proporcionada por Google Maps.',
    address:
      typeof raw.formattedAddress === 'string' ? raw.formattedAddress : 'Dirección no disponible',
    coordinates: { latitude: location.latitude, longitude: location.longitude },
    ratingAvg: rating,
    reviewCount: count,
    tags: typeof primaryType?.text === 'string' ? [primaryType.text] : [],
    review: null,
    googleMapsUri: validHttpUrl(raw.googleMapsUri),
    attributions,
  };
}
