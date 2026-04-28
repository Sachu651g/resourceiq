import React from 'react';
import { RankedMatchDTO } from '../../types';

interface MatchScoreCardProps {
  match: RankedMatchDTO;
  onDispatch?: (volunteerId: string) => void;
  dispatching?: boolean;
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-24 text-gray-500 truncate">{label}</span>
      <div className="flex-1 bg-gray-100 rounded-full h-1.5">
        <div
          className="bg-primary h-1.5 rounded-full transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-8 text-right text-gray-600 font-medium">{pct}%</span>
    </div>
  );
}

export function MatchScoreCard({ match, onDispatch, dispatching }: MatchScoreCardProps) {
  const totalPct = Math.round(match.matchScore * 100);

  const scoreColor =
    totalPct >= 70 ? 'text-green-600 bg-green-50 border-green-200' :
    totalPct >= 40 ? 'text-orange-600 bg-orange-50 border-orange-200' :
    'text-red-600 bg-red-50 border-red-200';

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">{match.volunteerName}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{match.distanceKm} km away</p>
        </div>
        <div className={`px-3 py-1.5 rounded-full border text-sm font-bold ${scoreColor}`}>
          {totalPct}%
        </div>
      </div>

      {/* Score breakdown */}
      <div className="space-y-2 mb-4">
        <ScoreBar label="Skill Match" value={match.skillCompatibility} />
        <ScoreBar label="Proximity" value={match.geographicProximity} />
        <ScoreBar label="Availability" value={match.availabilityOverlap} />
        <ScoreBar label="Performance" value={match.pastPerformance} />
      </div>

      {/* Top skills */}
      {match.topSkills.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-4">
          {match.topSkills.map(skill => (
            <span key={skill} className="text-xs px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">
              {skill}
            </span>
          ))}
        </div>
      )}

      {onDispatch && (
        <button
          onClick={() => onDispatch(match.volunteerId)}
          disabled={dispatching}
          className="btn-primary w-full text-sm py-2"
        >
          {dispatching ? 'Dispatching...' : '🚀 Dispatch Volunteer'}
        </button>
      )}
    </div>
  );
}
