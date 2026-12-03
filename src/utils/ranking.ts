export type PlaceScoreInput = { ratingAvg: number; reviewCount: number; distanceKm: number };

export function computeScore({ ratingAvg, reviewCount, distanceKm }: PlaceScoreInput): number {
  if (
    !Number.isFinite(ratingAvg) ||
    ratingAvg < 0 ||
    ratingAvg > 5 ||
    !Number.isInteger(reviewCount) ||
    reviewCount < 0 ||
    !Number.isFinite(distanceKm) ||
    distanceKm < 0
  ) {
    throw new RangeError('Los datos de calificación y distancia no son válidos.');
  }
  const minimumReviews = 10;
  const globalAverage = 4;
  const distanceWeight = 0.15;
  const bayesianAverage =
    (reviewCount * ratingAvg + minimumReviews * globalAverage) / (reviewCount + minimumReviews);
  return bayesianAverage - distanceWeight * distanceKm;
}

export function sortByScore<T extends PlaceScoreInput>(places: readonly T[]): T[] {
  return [...places].sort((a, b) => {
    // Los lugares sin reseñas se muestran después de los que ya tienen opiniones.
    if ((a.reviewCount === 0) !== (b.reviewCount === 0)) return a.reviewCount === 0 ? 1 : -1;
    return computeScore(b) - computeScore(a) || a.distanceKm - b.distanceKm;
  });
}
