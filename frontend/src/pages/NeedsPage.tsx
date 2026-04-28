import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { RootState, AppDispatch } from '../store';
import { fetchNeeds, selectNeed } from '../store/slices/needsSlice';
import { NeedsList } from '../components/needs/NeedsList';
import { NeedsMap } from '../components/needs/NeedsMap';
import { NeedsForm } from '../components/needs/NeedsForm';
import { BulkUploadForm } from '../components/needs/BulkUploadForm';
import { UrgencyTimeline } from '../components/needs/UrgencyTimeline';
import { Need } from '../types';

type Tab = 'list' | 'map' | 'timeline' | 'upload';

export function NeedsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { needs, loading } = useSelector((state: RootState) => state.needs);
  const [tab, setTab] = useState<Tab>('list');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    dispatch(fetchNeeds());
  }, [dispatch]);

  const handleNeedClick = (need: Need) => {
    dispatch(selectNeed(need));
    navigate(`/matching/${need.id}`);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    dispatch(fetchNeeds());
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Community Needs</h1>
          <p className="text-sm text-gray-500 mt-1">{needs.length} total needs</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          + Add Need
        </button>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Add Community Need</h2>
            <NeedsForm onSuccess={handleFormSuccess} onCancel={() => setShowForm(false)} />
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          {(['list', 'map', 'timeline', 'upload'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pb-3 text-sm font-medium capitalize border-b-2 transition-colors ${
                tab === t
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {t === 'upload' ? 'Bulk Upload' : t === 'timeline' ? 'Timeline' : t}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100">
        {tab === 'list' && (
          <NeedsList needs={needs} loading={loading.fetch} onNeedClick={handleNeedClick} />
        )}
        {tab === 'map' && (
          <div className="p-4">
            <NeedsMap needs={needs} onNeedClick={handleNeedClick} />
          </div>
        )}
        {tab === 'timeline' && <UrgencyTimeline />}
        {tab === 'upload' && (
          <div className="p-6 max-w-lg">
            <h3 className="font-semibold text-gray-900 mb-4">Bulk Upload Needs</h3>
            <BulkUploadForm onSuccess={() => dispatch(fetchNeeds())} />
          </div>
        )}
      </div>
    </div>
  );
}
