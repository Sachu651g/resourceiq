import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../store';
import { showToast } from '../store/slices/uiSlice';
import { KPICard } from '../components/shared/KPICard';
import { NeedsDonutChart } from '../components/dashboard/NeedsDonutChart';
import { generateMonthlyReport, downloadPdf, getDashboardKPIs, getNeedsByCategory } from '../api/reportsApi';
import { CardSkeleton } from '../components/shared/LoadingSkeleton';

export function ImpactPage() {
  const dispatch = useDispatch<AppDispatch>();
  const [kpis, setKpis] = useState<any>(null);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reportYear, setReportYear] = useState(new Date().getFullYear());
  const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [kpiData, catData] = await Promise.all([getDashboardKPIs(), getNeedsByCategory()]);
        setKpis(kpiData);
        setCategoryData(catData);
      } catch {
        // Error toast handled by interceptor
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      const blob = await generateMonthlyReport(reportYear, reportMonth);
      const monthName = new Date(reportYear, reportMonth - 1).toLocaleString('default', { month: 'long' });
      downloadPdf(blob, `ResourceIQ_Impact_${monthName}_${reportYear}.pdf`);
      dispatch(showToast({ type: 'success', message: 'Impact report downloaded!' }));
    } catch {
      // Error toast handled by interceptor
    } finally {
      setGenerating(false);
    }
  };

  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Impact Tracking</h1>
        <p className="text-sm text-gray-500 mt-1">Monitor outcomes and generate donor-ready reports</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading ? (
          [1, 2, 3, 4].map(i => <CardSkeleton key={i} />)
        ) : (
          <>
            <KPICard label="Active Needs" value={kpis?.totalActiveNeeds ?? '—'} color="red" icon={<span>🆘</span>} />
            <KPICard label="Deployed Today" value={kpis?.volunteersDeployedToday ?? '—'} color="blue" icon={<span>🚀</span>} />
            <KPICard label="Completed This Week" value={kpis?.tasksCompletedThisWeek ?? '—'} color="green" icon={<span>✅</span>} />
            <KPICard label="Avg Response Time" value={kpis ? `${kpis.averageResponseTimeHours}h` : '—'} color="orange" icon={<span>⏱</span>} />
          </>
        )}
      </div>

      {/* Charts + Report Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4">Needs by Category</h3>
          <NeedsDonutChart data={categoryData} />
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4">Generate Impact Report</h3>
          <p className="text-sm text-gray-500 mb-4">
            AI-generated PDF report with metrics and narrative, ready to share with donors.
          </p>

          <div className="flex gap-3 mb-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Month</label>
              <select
                value={reportMonth}
                onChange={e => setReportMonth(Number(e.target.value))}
                className="input text-sm"
              >
                {MONTHS.map((m, i) => (
                  <option key={i} value={i + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Year</label>
              <input
                type="number"
                value={reportYear}
                onChange={e => setReportYear(Number(e.target.value))}
                min="2020"
                max="2100"
                className="input text-sm"
              />
            </div>
          </div>

          <button
            onClick={handleGenerateReport}
            disabled={generating}
            className="btn-primary w-full"
          >
            {generating ? '⏳ Generating PDF...' : '📄 Generate & Download Report'}
          </button>

          <p className="text-xs text-gray-400 mt-2 text-center">
            Powered by Gemini AI · Takes ~15 seconds
          </p>
        </div>
      </div>
    </div>
  );
}
