import { livePlacesConfigured, supabaseConfig } from '@/config/env';
import type { CategoryId, Coordinates, Place } from '@/types/place';
import { getCategory } from '@/constants/categories';

const messages: Record<string, string> = {
  PLACES_NOT_CONFIGURED: 'Falta configurar la clave de Places en Supabase.',
  PLACES_ACCESS_DENIED:
    'Google rechazó la consulta. Revisa la API de Places, la facturación y las restricciones de la clave del servidor.',
  PLACES_QUOTA_EXCEEDED: 'Se alcanzó la cuota de Google. Inténtalo más tarde.',
  RATE_LIMITED: 'Se alcanzó el límite de consultas disponible. Inténtalo más tarde.',
  INVALID_REQUEST: 'No pudimos interpretar la ubicación o la categoría.',
  PLACE_NOT_FOUND: 'Este lugar ya no está disponible.',
};

export function parseLivePlace(input: unknown): Place {
  if (!input || typeof input !== 'object')
    throw new Error('La respuesta del servicio no es válida.');
  const data = input as Place;
  const coords = data.coordinates;
  if (
    data.source !== 'google' ||
    typeof data.googlePlaceId !== 'string' ||
    !/^[A-Za-z0-9_-]{1,255}$/.test(data.googlePlaceId) ||
    data.id !== `google:${data.googlePlaceId}` ||
    typeof data.name !== 'string' ||
    !getCategory(data.categoryId) ||
    typeof data.address !== 'string' ||
    typeof data.description !== 'string' ||
    !coords ||
    !Number.isFinite(coords.latitude) ||
    Math.abs(coords.latitude) > 90 ||
    !Number.isFinite(coords.longitude) ||
    Math.abs(coords.longitude) > 180 ||
    !Number.isFinite(data.ratingAvg) ||
    data.ratingAvg < 0 ||
    data.ratingAvg > 5 ||
    !Number.isInteger(data.reviewCount) ||
    data.reviewCount < 0 ||
    !Array.isArray(data.tags) ||
    !data.tags.every((tag) => typeof tag === 'string')
  ) {
    throw new Error('La respuesta del servicio no es válida.');
  }
  const safeUrl = (url: unknown) => {
    if (typeof url !== 'string') return undefined;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' ? parsed.href : undefined;
    } catch {
      return undefined;
    }
  };
  return {
    ...data,
    review: null,
    googleMapsUri: safeUrl(data.googleMapsUri),
    attributions: Array.isArray(data.attributions)
      ? data.attributions
          .filter((item) => item && typeof item.provider === 'string')
          .map((item) => ({ provider: item.provider, providerUri: safeUrl(item.providerUri) }))
      : [],
  };
}

async function invoke(body: object, signal?: AbortSignal) {
  if (!livePlacesConfigured) throw new Error('Configura Supabase para buscar lugares reales.');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 20000);
  try {
    const response = await fetch(`${supabaseConfig.url}/functions/v1/nearby-places`, {
      method: 'POST',
      headers: { apikey: supabaseConfig.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        messages[data.code] ??
          (response.status === 401
            ? 'Supabase no aceptó la clave pública configurada.'
            : 'No pudimos consultar los lugares. Comprueba tu conexión y la función de Supabase.'),
      );
    }
    return data;
  } catch (error) {
    if (controller.signal.aborted)
      throw new Error('La consulta se canceló o tardó demasiado. Inténtalo de nuevo.');
    if (error instanceof TypeError) throw new Error('No hay conexión con el servicio de lugares.');
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

export async function searchLivePlaces(
  coordinates: Coordinates,
  category?: CategoryId,
  signal?: AbortSignal,
): Promise<Place[]> {
  const data = await invoke({ action: 'nearby', ...coordinates, category, radius: 2000 }, signal);
  if (!Array.isArray(data.places) || data.source !== 'google')
    throw new Error('La respuesta del servicio no es válida.');
  return data.places.map(parseLivePlace);
}

export async function getLivePlace(id: string, signal?: AbortSignal): Promise<Place> {
  const placeId = id.startsWith('google:') ? id.slice(7) : '';
  if (!/^[A-Za-z0-9_-]{1,255}$/.test(placeId))
    throw new Error('El identificador del lugar no es válido.');
  const data = await invoke({ action: 'details', placeId }, signal);
  return parseLivePlace(data.place);
}
