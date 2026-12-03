import { formatDistance, haversineKm } from '@/utils/distance';

describe('distancia geográfica', () => {
  const origin = { latitude: 0, longitude: 0 };

  it('calcula cero en la misma posición y aproximadamente 111 km por grado en el ecuador', () => {
    expect(haversineKm(origin, origin)).toBe(0);
    expect(haversineKm(origin, { latitude: 0, longitude: 1 })).toBeCloseTo(111.195, 2);
  });

  it('es simétrica y maneja puntos antípodas sin valores NaN', () => {
    const target = { latitude: 19.4, longitude: -99.1 };
    expect(haversineKm(origin, target)).toBeCloseTo(haversineKm(target, origin));
    expect(haversineKm(origin, { latitude: 0, longitude: 180 })).toBeCloseTo(Math.PI * 6371);
  });

  it('rechaza coordenadas y distancias inválidas', () => {
    expect(() => haversineKm(origin, { latitude: 100, longitude: 0 })).toThrow(RangeError);
    expect(() => formatDistance(-1)).toThrow(RangeError);
  });

  it('muestra metros o kilómetros según la distancia', () => {
    expect(formatDistance(0.325)).toBe('325 m');
    expect(formatDistance(1.25)).toBe('1.3 km');
  });
});
