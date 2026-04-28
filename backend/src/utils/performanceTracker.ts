/**
 * Computes a volunteer's past performance score normalized to [0, 1].
 * Returns 0.5 (neutral) when no ratings exist.
 *
 * Formula: (ratingSum / totalRatings) / 5
 * Star ratings are 1–5, so dividing by 5 normalizes to [0.2, 1.0].
 */
export function computePerformance(ratingSum: number, totalRatings: number): number {
  if (totalRatings === 0) return 0.5;
  const average = ratingSum / totalRatings;
  return average / 5;
}
