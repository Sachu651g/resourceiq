import React from 'react';

interface UrgencyBadgeProps {
  score: number;
  showScore?: boolean;
  size?: 'sm' | 'md';
}

export function UrgencyBadge({ score, showScore = true, size = 'md' }: UrgencyBadgeProps) {
  const band = score <= 33 ? 'green' : score <= 66 ? 'amber' : 'red';

  const styles: Record<string, string> = {
    green: 'bg-green-100 text-green-800 border-green-300',
    amber: 'bg-orange-100 text-orange-800 border-orange-300',
    red: 'bg-red-100 text-red-800 border-red-300',
  };

  const labels: Record<string, string> = {
    green: 'Low',
    amber: 'Medium',
    red: 'Critical',
  };

  const sizeClass = size === 'sm' ? 'text-xs px-1.5 py-0.5' : 'text-sm px-2.5 py-1';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium ${styles[band]} ${sizeClass}`}
      data-urgency-band={band}
      data-urgency-score={score}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${band === 'green' ? 'bg-green-500' : band === 'amber' ? 'bg-orange-500' : 'bg-red-500'}`} />
      {labels[band]}
      {showScore && <span className="opacity-70">({score})</span>}
    </span>
  );
}
