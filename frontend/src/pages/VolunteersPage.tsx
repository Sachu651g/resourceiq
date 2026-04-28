import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { fetchVolunteers } from '../store/slices/volunteersSlice';
import { VolunteerForm } from '../components/volunteers/VolunteerForm';
import { TableSkeleton } from '../components/shared/LoadingSkeleton';
import { Volunteer } from '../types';

export function VolunteersPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { volunteers, loading } = useSelector((state: RootState) => state.volunteers);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    dispatch(fetchVolunteers());
  }, [dispatch]);

  const filtered = volunteers.filter(v =>
    v.fullName.toLowerCase().includes(search.toLowerCase()) ||
    v.skills.some(s => s.toLowerCase().includes(search.toLowerCase()))
  );

  const handleFormSuccess = () => {
    setShowForm(false);
    dispatch(fetchVolunteers());
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Volunteers</h1>
          <p className="text-sm text-gray-500 mt-1">{volunteers.length} registered volunteers</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          + Register Volunteer
        </button>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6 my-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Register Volunteer</h2>
            <VolunteerForm onSuccess={handleFormSuccess} onCancel={() => setShowForm(false)} />
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <input
          type="text"
          placeholder="Search by name or skill..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input pl-9 max-w-sm"
        />
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100">
        {loading.fetch ? (
          <div className="p-4"><TableSkeleton rows={8} /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-3xl mb-2">👥</p>
            <p className="text-sm">No volunteers found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Skills</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Rating</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Tasks</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((v: Volunteer) => (
                  <tr key={v.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{v.fullName}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {v.skills.slice(0, 3).map(s => (
                          <span key={s} className="text-xs px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">{s}</span>
                        ))}
                        {v.skills.length > 3 && (
                          <span className="text-xs text-gray-400">+{v.skills.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-yellow-500">★</span>
                      <span className="text-sm text-gray-700 ml-1">
                        {v.totalRatings > 0 ? (v.pastPerformance * 5).toFixed(1) : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{v.totalTasksCompleted}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {v.availabilitySchedule.length} slot{v.availabilitySchedule.length !== 1 ? 's' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
