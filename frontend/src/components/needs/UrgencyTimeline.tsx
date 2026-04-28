import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { getUrgencyTimeline } from '../../api/needsApi';
import { NeedCategory } from '../../types';
import { LoadingSkeleton } from '../shared/LoadingSkeleton';

const CATEGORIES: NeedCategory[] = [
  'Food', 'Medical', 'Education', 'Shelter',
  'Mental Health', 'Infrastructure', 'Employment',
];

const COLORS = ['#1A56DB', '#057A55', '#FF5A1F', '#E02424', '#7C3AED', '#0891B2', '#D97706'];

export function UrgencyTimeline() {
  const needs = useSelector((state: RootState) => state.needs.needs);
  const [selectedCategory, setSelectedCategory] = useState<NeedCategory | 'all'>('all');
  const [timelineData, setTimelineData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const filteredNeeds = selectedCategory === 'all'
    ? needs
    : needs.filter(n => n.category === selectedCategory);

  useEffect(() => {
    if (filteredNeeds.length === 0) {
      setTimelineData([]);
      return;
    }

    const loadTimelines = async () => {
      setLoading(true);
      try {
        // Load timeline for top 5 needs by urgency
        const topNeeds = [...filteredNeeds]
          .sort((a, b) => b.urgencyScore - a.urgencyScore)
          .slice(0, 5);

        const timelines = await Promise.all(
          topNeeds.map(n => getUrgencyTimeline(n.id, 30).then(pts => ({ need: n, points: pts })))
        );

        // Merge into chart-friendly format keyed by date
        const dateMap: Record<string, Record<string, number>> = {};
        timelines.forEach(({ need, points }) => {
          points.forEach((pt: any) => {
            if (!dateMap[pt.date]) dateMap[pt.date] = {};
            dateMap[pt.date][need.id] = pt.urgencyScore;
          });
        });

        const chartData = Object.entries(dateMap)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, scores]) => ({ date, ...scores }));

        setTimelineData(chartData);
      } catch {
        // silent fail
      } finally {
        setLoading(false);
      }
    };

    loadTimelines();
  }, [selectedCategory, needs.length]);

  const topNeeds = [...filteredNeeds]
    .sort((a, b) => b.urgencyScore - a.urgencyScore)
    .slice(0, 5);

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-gray-700">Filter by category:</label>
        <select
          value={selectedCategory}
          onChange={e => setSelectedCategory(e.target.value as NeedCategory | 'all')}
          className="input py-1 text-sm max-w-xs"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : timelineData.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-2xl mb-2">📈</p>
          <p className="text-sm">No timeline data available yet</p>
          <p className="text-xs mt-1">Data appears after needs are classified</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={timelineData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            {topNeeds.map((need, i) => (
              <Line
                key={need.id}
                type="monotone"
                dataKey={need.id}
                name={`${need.category} (${need.id.slice(0, 6)})`}
                stroke={COLORS[i % COLORS.length]}
                strokeWidth={2}
                dot={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
