import { Volunteer, Need, MatchScore, RankedMatch } from '../models';
import { haversineKm } from '../utils/haversine';

const MAX_RADIUS_KM = 50;
const MIN_MATCH_THRESHOLD = 0.1;

export class MatchingEngine {
  /**
   * Computes a composite match score between a volunteer and a need.
   * Formula: skill×0.35 + proximity×0.25 + availability×0.25 + performance×0.15
   */
  computeMatchScore(volunteer: Volunteer, need: Need): MatchScore {
    const skillCompatibility = this.computeSkillCompatibility(volunteer, need);
    const geographicProximity = this.computeGeographicProximity(volunteer, need);
    const availabilityOverlap = this.computeAvailabilityOverlap(volunteer, need);
    const pastPerformance = volunteer.totalRatings === 0 ? 0.5 : volunteer.pastPerformance;

    const total =
      skillCompatibility * 0.35 +
      geographicProximity * 0.25 +
      availabilityOverlap * 0.25 +
      pastPerformance * 0.15;

    return {
      total: Math.min(1, Math.max(0, total)),
      skillCompatibility,
      geographicProximity,
      availabilityOverlap,
      pastPerformance,
    };
  }

  /**
   * Ranks all volunteers for a given need, returns top matches sorted descending.
   */
  rankVolunteers(volunteers: Volunteer[], need: Need): RankedMatch[] {
    const scored = volunteers.map(volunteer => {
      const score = this.computeMatchScore(volunteer, need);
      const distanceKm = haversineKm(
        volunteer.location.latitude,
        volunteer.location.longitude,
        need.location.latitude,
        need.location.longitude
      );
      return { volunteer, score, distanceKm };
    });

    // Sort descending by total score
    scored.sort((a, b) => b.score.total - a.score.total);

    return scored.map((item, index) => ({
      volunteer: item.volunteer,
      score: item.score,
      rank: index + 1,
      distanceKm: item.distanceKm,
    }));
  }

  /**
   * Returns top N matches above the minimum threshold.
   */
  getTopMatches(volunteers: Volunteer[], need: Need, topN = 3): RankedMatch[] {
    const ranked = this.rankVolunteers(volunteers, need);
    return ranked
      .filter(m => m.score.total >= MIN_MATCH_THRESHOLD)
      .slice(0, topN);
  }

  hasNoSuitableVolunteers(volunteers: Volunteer[], need: Need): boolean {
    return volunteers.every(v => this.computeMatchScore(v, need).total < MIN_MATCH_THRESHOLD);
  }

  // ─── Scoring Components ──────────────────────────────────────────────────

  /**
   * Jaccard similarity between volunteer skills and need's category-implied skills.
   */
  private computeSkillCompatibility(volunteer: Volunteer, need: Need): number {
    const requiredSkills = this.getCategorySkills(need.category);
    if (requiredSkills.length === 0) return 0.5;

    const volunteerSkillSet = new Set<string>(volunteer.skills);
    const requiredSkillSet = new Set<string>(requiredSkills);

    const intersection = [...requiredSkillSet].filter(s => volunteerSkillSet.has(s)).length;
    const union = new Set([...volunteerSkillSet, ...requiredSkillSet]).size;

    return union === 0 ? 0 : intersection / union;
  }

  /**
   * Geographic proximity score: 1 - clamp(distance / MAX_RADIUS_KM, 0, 1)
   */
  private computeGeographicProximity(volunteer: Volunteer, need: Need): number {
    const distKm = haversineKm(
      volunteer.location.latitude,
      volunteer.location.longitude,
      need.location.latitude,
      need.location.longitude
    );
    return 1 - Math.min(distKm / MAX_RADIUS_KM, 1);
  }

  /**
   * Availability overlap: fraction of a standard 8-hour workday covered by volunteer schedule.
   * Uses a simplified model: checks if volunteer has any availability on weekdays.
   */
  private computeAvailabilityOverlap(volunteer: Volunteer, need: Need): number {
    if (volunteer.availabilitySchedule.length === 0) return 0;

    // Count total available hours per week
    const totalAvailableHours = volunteer.availabilitySchedule.reduce(
      (sum, slot) => sum + Math.max(0, slot.endHour - slot.startHour),
      0
    );

    // Normalize: 40 hours/week = full availability (score 1.0)
    const MAX_WEEKLY_HOURS = 40;
    return Math.min(totalAvailableHours / MAX_WEEKLY_HOURS, 1);
  }

  /**
   * Maps need category to relevant volunteer skills.
   */
  private getCategorySkills(category: string): string[] {
    const mapping: Record<string, string[]> = {
      'Food': ['Cooking', 'Logistics', 'Driving'],
      'Medical': ['Medical'],
      'Education': ['Teaching'],
      'Shelter': ['Construction', 'Logistics'],
      'Mental Health': ['Counseling'],
      'Infrastructure': ['Construction', 'IT', 'Logistics'],
      'Employment': ['Administration', 'IT', 'Teaching'],
    };
    return mapping[category] || [];
  }
}
