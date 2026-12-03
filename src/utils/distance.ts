import type { Coordinates } from '@/types/place';

function validateCoordinates({ latitude, longitude }: Coordinates) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw new RangeError('Las coordenadas deben ser latitudes y longitudes válidas.');
  }
}

export function haversineKm(from: Coordinates, to: Coordinates): number {
  validateCoordinates(from);
  validateCoordinates(to);
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(to.latitude - from.latitude);
  const longitudeDelta = radians(to.longitude - from.longitude);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function formatDistance(km: number): string {
  if (!Number.isFinite(km) || km < 0) throw new RangeError('Distancia inválida.');
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}
