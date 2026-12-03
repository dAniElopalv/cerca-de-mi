import {
  communityError,
  initialDisplayName,
  photoPath,
  validateDisplayName,
  validateGooglePlaceId,
  validateReview,
} from '@/services/community.validation';
import { rankPlaces } from '@/services/places.service';
import type { Place } from '@/types/place';

describe('Datos de perfiles y reseñas', () => {
  test('normaliza nombres y comentarios antes de enviarlos', () => {
    expect(validateDisplayName('  María López  ')).toBe('María López');
    expect(validateReview(4, '  Buena atención  ')).toEqual({
      rating: 4,
      comment: 'Buena atención',
    });
    expect(initialDisplayName('')).toBe('Explorador');
    expect(initialDisplayName('A')).toBe('Explorador');
    expect(initialDisplayName('a'.repeat(80))).toHaveLength(60);
  });
  test.each(['', ' ', 'a', 'a'.repeat(61)])('rechaza un nombre fuera del límite: %s', (name) => {
    expect(() => validateDisplayName(name)).toThrow();
  });
  test.each([0, 6, 2.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rechaza estrellas inválidas: %s',
    (rating) => {
      expect(() => validateReview(rating, 'Buena atención')).toThrow();
    },
  );
  test.each(['', '  ', 'ab', 'a'.repeat(2001)])(
    'rechaza comentarios vacíos o fuera del límite',
    (comment) => {
      expect(() => validateReview(5, comment)).toThrow();
    },
  );
  test('solo admite identificadores de Google, sin prefijos ni filtros inyectados', () => {
    expect(validateGooglePlaceId('ChIJ_ABC-123')).toBe('ChIJ_ABC-123');
    for (const input of ['google:ChIJ123', 'id,other', 'id.eq.1', '', 'a'.repeat(256)])
      expect(() => validateGooglePlaceId(input)).toThrow();
  });
  test('guarda fotos solo en la carpeta del usuario y con formatos de imagen', () => {
    expect(photoPath('user_Abc123', 'image/png', '17-x1')).toEqual({
      path: 'user_Abc123/17-x1.png',
      contentType: 'image/png',
    });
    expect(photoPath('user_Abc123', undefined, 'a').path).toBe('user_Abc123/a.jpg');
    expect(() => photoPath('user_Abc123', 'image/gif', 'a')).toThrow();
    expect(() => photoPath('user_Abc/../x', 'image/jpeg', 'a')).toThrow();
    expect(() => photoPath('user_Abc123', 'image/jpeg', '../a')).toThrow();
  });
  test('no muestra mensajes técnicos ni valores privados del proveedor', () => {
    const message = 'sk_test_valor_privado_de_ejemplo';
    expect(communityError({ code: 'PGRST301', message }).message).toContain('iniciar sesión');
    expect(communityError({ code: 'unknown', message }).message).not.toContain(message);
    expect(communityError({ code: '__proto__' })).toBeInstanceOf(Error);
  });
});

describe('Orden de calificaciones con dos fuentes', () => {
  const base: Place = {
    id: 'google:a',
    source: 'google',
    googlePlaceId: 'a',
    name: 'Lugar A',
    categoryId: 'cafeteria',
    description: '',
    address: '',
    coordinates: { latitude: 19, longitude: -99 },
    ratingAvg: 5,
    reviewCount: 100,
    tags: [],
    review: null,
  };
  test('usa las opiniones propias sin cambiar ni atribuir a Google sus valores', () => {
    const own = { ...base, communityRating: { average: 2, count: 20 } };
    const google = { ...base, id: 'google:b', googlePlaceId: 'b', ratingAvg: 4 };
    const result = rankPlaces([own, google], base.coordinates, { sort: 'rating' });
    expect(result.map((place) => place.id)).toEqual(['google:b', 'google:a']);
    expect(result[1]?.ratingAvg).toBe(5);
    expect(result[1]?.communityRating?.average).toBe(2);
    expect(rankPlaces([own, google], base.coordinates, {})[0]?.id).toBe('google:b');
  });
  test('el orden por cercanía sigue dependiendo de la distancia', () => {
    const far = {
      ...base,
      id: 'google:far',
      coordinates: { latitude: 20, longitude: -99 },
      communityRating: { average: 5, count: 100 },
    };
    expect(rankPlaces([far, base], base.coordinates, { sort: 'distance' })[0]?.id).toBe(base.id);
  });
});
