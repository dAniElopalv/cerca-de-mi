import {
  buildNearbyBody,
  normalizeGooglePlace,
  parseRequest,
  placeFields,
} from '../supabase/functions/nearby-places/logic';
import { getLivePlace, parseLivePlace, searchLivePlaces } from '@/services/live-places.service';
import { rankPlaces } from '@/services/places.service';

jest.mock('@/config/env', () => ({
  livePlacesConfigured: true,
  supabaseConfig: { url: 'https://example.supabase.co', anonKey: 'sb_publishable_test_only' },
}));

const raw = {
  id: 'ChIJ_test-123',
  displayName: { text: 'Café real' },
  location: { latitude: 19.41, longitude: -99.17 },
  types: ['cafe'],
  rating: 4.5,
  userRatingCount: 120,
  formattedAddress: 'Dirección de prueba',
  googleMapsUri: 'https://maps.google.com/?cid=123',
};

describe('contrato de búsqueda real', () => {
  test.each([
    null,
    [],
    { action: 'unknown' },
    { action: 'nearby', latitude: 91, longitude: 0 },
    { action: 'nearby', latitude: 0, longitude: NaN },
    { action: 'nearby', latitude: '19', longitude: 0 },
    { action: 'nearby', latitude: 0, longitude: 0, radius: 10001 },
    { action: 'nearby', latitude: 0, longitude: 0, category: '__proto__' },
    { action: 'details', placeId: '../secrets' },
  ])('rechaza entradas inválidas: %p', (input) => {
    expect(() => parseRequest(input)).toThrow();
  });

  it('limita alcance, categoría y cantidad sin solicitar reseñas ni fotos', () => {
    const input = parseRequest({
      action: 'nearby',
      latitude: 19,
      longitude: -99,
      category: 'cafeteria',
    });
    if (input.action !== 'nearby') throw new Error('Expected nearby');
    expect(buildNearbyBody(input)).toMatchObject({
      includedTypes: ['cafe'],
      maxResultCount: 20,
      locationRestriction: { circle: { radius: 2000 } },
    });
    expect(placeFields).not.toContain('*');
    expect(placeFields).not.toContain('reviews');
    expect(placeFields).not.toContain('photos');
  });

  it('normaliza datos reales, distingue su fuente y elimina enlaces inseguros', () => {
    const place = normalizeGooglePlace({
      ...raw,
      googleMapsUri: 'javascript:alert(1)',
      attributions: [{ provider: 'Proveedor', providerUri: 'http://unsafe.test' }],
    });
    expect(place).toMatchObject({
      source: 'google',
      id: 'google:ChIJ_test-123',
      categoryId: 'cafeteria',
      ratingAvg: 4.5,
      reviewCount: 120,
      review: null,
    });
    expect(place?.googleMapsUri).toBeUndefined();
    expect(place?.attributions[0]?.providerUri).toBeUndefined();
    expect(parseLivePlace(place)).toMatchObject({ source: 'google', review: null });
  });

  it('excluye lugares cerrados permanentemente o con coordenadas inválidas', () => {
    expect(normalizeGooglePlace({ ...raw, businessStatus: 'CLOSED_PERMANENTLY' })).toBeNull();
    expect(
      normalizeGooglePlace({ ...raw, location: { latitude: Infinity, longitude: 0 } }),
    ).toBeNull();
  });

  it('rechaza datos del cliente que podrían confundirse con ejemplos o romper el ranking', () => {
    const place = normalizeGooglePlace(raw)!;
    expect(() => parseLivePlace({ ...place, source: 'demo' })).toThrow();
    expect(() => parseLivePlace({ ...place, reviewCount: -1 })).toThrow();
    expect(() =>
      parseLivePlace({ ...place, coordinates: { latitude: 91, longitude: 0 } }),
    ).toThrow();
  });

  it('filtra y ordena los resultados existentes conservando la atribución', () => {
    const place = parseLivePlace(normalizeGooglePlace(raw));
    const results = rankPlaces([place], raw.location, { query: 'cafe', sort: 'distance' });
    expect(results[0]).toMatchObject({ id: place.id, source: 'google', distanceKm: 0 });
    expect(rankPlaces([place], raw.location, { query: 'no existe' })).toEqual([]);
  });
});

describe('cliente de lugares reales', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('envía la consulta a Supabase y comprueba el contrato devuelto', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ source: 'google', places: [normalizeGooglePlace(raw)] }),
    });
    global.fetch = fetchMock;
    const places = await searchLivePlaces(raw.location, 'cafeteria');
    expect(places[0]?.source).toBe('google');
    const [url, options] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://example.supabase.co/functions/v1/nearby-places');
    expect(JSON.parse(options.body)).toMatchObject({
      action: 'nearby',
      category: 'cafeteria',
      radius: 2000,
    });
  });

  it('explica el límite de consultas sin usar ejemplos como respuesta', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: false, status: 429, json: async () => ({ code: 'RATE_LIMITED' }) });
    await expect(searchLivePlaces(raw.location)).rejects.toThrow('límite de consultas');
  });

  it('maneja pérdida de conexión y respuestas inválidas sin ocultarlas', async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError('Network failed'));
    await expect(searchLivePlaces(raw.location)).rejects.toThrow('No hay conexión');
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ source: 'demo', places: [] }) });
    await expect(searchLivePlaces(raw.location)).rejects.toThrow('respuesta del servicio');
  });

  it('rechaza identificadores inválidos antes de usar la red', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock;
    await expect(getLivePlace('google:../../private')).rejects.toThrow('identificador');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
