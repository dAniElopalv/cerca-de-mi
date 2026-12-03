import { computeScore, sortByScore } from '@/utils/ranking';

describe('ranking bayesiano del MVP', () => {
  it('evita que una única reseña perfecta desplace a un lugar consolidado', () => {
    const newPlace = { ratingAvg: 5, reviewCount: 1, distanceKm: 0.2 };
    const established = { ratingAvg: 4.7, reviewCount: 500, distanceKm: 0.2 };
    expect(sortByScore([newPlace, established])).toEqual([established, newPlace]);
  });

  it('penaliza la distancia cuando los demás datos son iguales', () => {
    const place = { ratingAvg: 4.5, reviewCount: 20, distanceKm: 0 };
    expect(computeScore(place) - computeScore({ ...place, distanceKm: 2 })).toBeCloseTo(0.3);
  });

  it('muestra después los lugares sin reseñas, sin modificar el arreglo original', () => {
    const unrated = { ratingAvg: 0, reviewCount: 0, distanceKm: 0 };
    const rated = { ratingAvg: 3, reviewCount: 15, distanceKm: 1 };
    const original = [unrated, rated];
    expect(sortByScore(original)).toEqual([rated, unrated]);
    expect(original).toEqual([unrated, rated]);
    expect(computeScore(unrated)).toBe(4);
  });

  it.each([
    { ratingAvg: 6, reviewCount: 2, distanceKm: 1 },
    { ratingAvg: 4, reviewCount: -1, distanceKm: 1 },
    { ratingAvg: 4, reviewCount: 1.5, distanceKm: 1 },
    { ratingAvg: 4, reviewCount: 2, distanceKm: Number.NaN },
  ])('rechaza valores inválidos: %j', (place) => {
    expect(() => computeScore(place)).toThrow(RangeError);
  });
});
