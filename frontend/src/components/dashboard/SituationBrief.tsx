import React, { useEffect, useState } from 'react';
import { getSituationBrief } from '../../api/geminiApi';
import { LoadingSkeleton } from '../shared/LoadingSkeleton';

export function SituationBrief() {
  const [brief, setBrief] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBrief = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getSituationBrief();
      setBrief(result.brief);
      setMessage(result.message || null);
    } catch {
      setError('Failed to load situation brief');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBrief(); }, []);

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2">
          <span>🤖</span> AI Situation Brief
        </h3>
        <button
          onClick={fetchBrief}
          disabled={loading}
          className="text-xs text-primary hover:underline disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton lines={4} />
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : message ? (
        <p className="text-sm text-gray-500 italic">{message}</p>
      ) : brief ? (
        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{brief}</p>
      ) : null}
    </div>
  );
}
