import React from 'react';
import { ActivityEntry } from '../../types';
import { LoadingSkeleton } from '../shared/LoadingSkeleton';

const ACTIVITY_ICONS: Record<string, string> = {
  need_created: '🆘',
  need_classified: '🤖',
  need_merged: '🔗',
  volunteer_registered: '👤',
  volunteer_dispatched: '🚀',
  task_accepted: '✅',
  task_started: '▶️',
  task_completed: '🏁',
  task_verified: '✔️',
  task_declined: '❌',
  report_generated: '📄',
};

interface ActivityFeedProps {
  entries: ActivityEntry[];
  loading?: boolean;
}

function timeAgo(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function ActivityFeed({ entries, loading }: ActivityFeedProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <LoadingSkeleton key={i} lines={2} />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <p className="text-2xl mb-2">📋</p>
        <p className="text-sm">No activity yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-80 overflow-y-auto">
      {entries.map(entry => (
        <div key={entry.id} className="flex items-start gap-3 py-2 border-b border-gray-50 last:border-0">
          <span className="text-lg flex-shrink-0">{ACTIVITY_ICONS[entry.type] || '📌'}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-700 truncate">{entry.description}</p>
            <p className="text-xs text-gray-400">{entry.actorName} · {timeAgo(entry.timestamp)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
