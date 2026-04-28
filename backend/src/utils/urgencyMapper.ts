import { UrgencyBand } from '../models';

/**
 * Maps an urgency score (0–100) to a color band.
 * green: [0, 33], amber: [34, 66], red: [67, 100]
 */
export function mapUrgencyToBand(score: number): UrgencyBand {
  if (score <= 33) return 'green';
  if (score <= 66) return 'amber';
  return 'red';
}
