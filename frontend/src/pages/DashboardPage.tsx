import React, { useEffect, useState } from 'react';
import { orderBy, limit } from 'firebase/firestore';
import { KPICard } from '../components/shared/KPICard';
import { NeedsDonutChart } from '../components/dashboard/NeedsDonutChart';
import { UrgencyBarChart } from '../components/dashboard/UrgencyBarChart';
import { VolunteerUtilizationGauge } from '../components/dashboard/VolunteerUtilizationGauge';
import { ActivityFeed } from '../components/dashboard/ActivityFeed';
import { SituationBrief } from '../components/dashboard/SituationBrief';
import { getDashboardKPIs, getNeedsByCategory, getNeedsByUrgency } from '../api/reportsApi';
import { useFirestoreListener } from '../hooks/useFirestoreListener';
import { ActivityEntry } from '../types';

export function DashboardPage() {
  const [kpis, setKpis] = useState<any>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [urgencyData, setUrgencyData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Real-time activity feed via Firestore listener
  useFirestoreListener({
    collectionPath: 'activity_feed',
    constraints: [orderBy('timestamp', 'desc'), limit(20)],
    onData: (docs) => setActivity(docs as ActivityEntry[]),
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [kpiData, catData, urgData] = await Promise.all([
          getDashboardKPIs(),
          getNeedsByCategory(),
          getNeedsByUrgency(),
        ]);
        setKpis(kpiData);
        setCategoryData(catData);
        setUrgencyData(urgData);
      } catch {
        // Errors handled by axios interceptor toast
      } finally {
        setLoading(false);
      }
    };
    load();

    // Refresh KPIs every 30 seconds
    const interval = setInterval(load, 30_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Operations Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Real-time overview of community needs and volunteer deployment</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          label="Active Needs"
          value={kpis?.totalActiveNeeds ?? '—'}
          icon={<span className="text-xl">🆘</span>}
          color="red"
          loading={loading}
        />
        <KPICard
          label="Deployed Today"
          value={kpis?.volunteersDeployedToday ?? '—'}
          icon={<span className="text-xl">🚀</span>}
          color="blue"
          loading={loading}
        />
        <KPICard
          label="Completed This Week"
          value={kpis?.tasksCompletedThisWeek ?? '—'}
          icon={<span className="text-xl">✅</span>}
          color="green"
          loading={loading}
        />
        <KPICard
          label="Avg Response Time"
          value={kpis ? `${kpis.averageResponseTimeHours}h` : '—'}
          icon={<span className="text-xl">⏱</span>}
          color="orange"
          loading={loading}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4">Needs by Category</h3>
          <NeedsDonutChart data={categoryData} />
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4">Urgency Distribution</h3>
          <UrgencyBarChart data={urgencyData} />
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4">Volunteer Utilization</h3>
          <VolunteerUtilizationGauge rate={kpis?.volunteerUtilizationRate ?? 0} />
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SituationBrief />

        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4">Live Activity Feed</h3>
          <ActivityFeed entries={activity} loading={loading && activity.length === 0} />
        </div>
      </div>
    </div>
  );
}
