import { rankPlaces } from '@/services/places.service';
import type { Place } from '@/types/place';

const origin = { latitude: 0, longitude: 0 };
// Fixtures exclusivas de pruebas; la app no importa estos datos ni llama a Google.
const cafe: Place = {
  id: 'google:test_cafe',
  googlePlaceId: 'test_cafe',
  source: 'google',
  name: 'Café de prueba',
  categoryId: 'cafeteria',
  description: 'Café con terraza',
  address: 'Dirección de prueba',
  coordinates: { latitude: 0.001, longitude: 0 },
  ratingAvg: 4.3,
  reviewCount: 35,
  tags: ['terraza'],
  review: null,
};
const bank: Place = {
  ...cafe,
  id: 'google:test_bank',
  googlePlaceId: 'test_bank',
  name: 'Banco de prueba',
  categoryId: 'banco',
  description: 'Banco',
  tags: [],
  ratingAvg: 4.8,
  coordinates: { latitude: 0.01, longitude: 0 },
};

describe('filtrar resultados del proveedor', () => {
  it('encuentra nombres sin depender de mayúsculas ni acentos', () => {
    expect(
      rankPlaces([cafe, bank], origin, { query: '  CAFE DE PRUEBA  ' }).map((place) => place.id),
    ).toEqual([cafe.id]);
  });
  it('combina categoría y texto', () => {
    expect(
      rankPlaces([cafe, bank], origin, { category: 'cafeteria', query: 'terraza' }).map(
        (place) => place.id,
      ),
    ).toEqual([cafe.id]);
    expect(rankPlaces([cafe, bank], origin, { category: 'banco', query: 'café' })).toEqual([]);
  });
  it('conserva todos los resultados del proveedor si no hay filtros', () => {
    const results = rankPlaces([cafe, bank], origin, {});
    expect(results).toHaveLength(2);
    expect(results.every((place) => place.source === 'google')).toBe(true);
  });
  it('ordena por distancia o calificación sin modificar los resultados originales', () => {
    const input = [bank, cafe];
    expect(rankPlaces(input, origin, { sort: 'distance' }).map((place) => place.id)).toEqual([
      cafe.id,
      bank.id,
    ]);
    expect(rankPlaces(input, origin, { sort: 'rating' }).map((place) => place.id)).toEqual([
      bank.id,
      cafe.id,
    ]);
    expect(input).toEqual([bank, cafe]);
    expect(input[0]).not.toHaveProperty('distanceKm');
  });
  it('no inventa resultados si el proveedor está vacío o no hay coincidencias', () => {
    expect(rankPlaces([], origin, {})).toEqual([]);
    expect(rankPlaces([cafe, bank], origin, { query: 'zzzzzz' })).toEqual([]);
  });
});
