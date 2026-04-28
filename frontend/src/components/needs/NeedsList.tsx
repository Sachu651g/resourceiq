import React from 'react';
import { Need } from '../../types';
import { UrgencyBadge } from '../shared/UrgencyBadge';
import { TableSkeleton } from '../shared/LoadingSkeleton';

interface NeedsListProps {
  needs: Need[];
  loading?: boolean;
  onNeedClick?: (need: Need) => void;
}

export function NeedsList({ needs, loading, onNeedClick }: NeedsListProps) {
  if (loading) return <TableSkeleton rows={8} />;

  if (needs.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-3xl mb-2">📋</p>
        <p className="text-sm">No needs found</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Category</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Description</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Urgency</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Affected</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {needs.map(need => (
            <tr
              key={need.id}
              onClick={() => onNeedClick?.(need)}
              className="hover:bg-gray-50 cursor-pointer transition-colors"
            >
              <td className="px-4 py-3 font-medium text-gray-900">{need.category}</td>
              <td className="px-4 py-3 text-gray-600 max-w-md truncate">{need.severityDescription}</td>
              <td className="px-4 py-3">
                <UrgencyBadge score={need.urgencyScore} size="sm" />
              </td>
              <td className="px-4 py-3 text-gray-600">{need.affectedPopulation}</td>
              <td className="px-4 py-3">
                <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700 capitalize">
                  {need.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
