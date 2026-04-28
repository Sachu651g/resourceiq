import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { getVolunteer } from '../api/volunteersApi';
import { Volunteer } from '../types';
import { CardSkeleton } from '../components/shared/LoadingSkeleton';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function VolunteerProfilePage() {
  const { user } = useSelector((state: RootState) => state.auth);
  const [volunteer, setVolunteer] = useState<Volunteer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;
    // In a real app, look up volunteer by Firebase UID
    setLoading(false);
  }, [user]);

  if (loading) {
    return (
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map(i => <CardSkeleton key={i} />)}
      </div>
    );
  }

  if (!volunteer) {
    return (
      <div className="p-6 text-center py-16">
        <p className="text-3xl mb-3">👤</p>
        <p className="font-medium text-gray-700">Profile not found</p>
        <p className="text-sm text-gray-400 mt-1">Your volunteer profile hasn't been set up yet.</p>
      </div>
    );
  }

  const avgRating = volunteer.totalRatings > 0
    ? (volunteer.pastPerformance * 5).toFixed(1)
    : 'No ratings yet';

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white text-2xl font-bold">
            {volunteer.fullName[0]}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{volunteer.fullName}</h2>
            <p className="text-sm text-gray-500">{volunteer.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{volunteer.totalTasksCompleted}</p>
            <p className="text-xs text-gray-500 mt-1">Tasks Completed</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-yellow-500">★ {avgRating}</p>
            <p className="text-xs text-gray-500 mt-1">Average Rating ({volunteer.totalRatings} reviews)</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Skills</h3>
            <div className="flex flex-wrap gap-2">
              {volunteer.skills.map(s => (
                <span key={s} className="text-xs px-3 py-1 bg-blue-50 text-blue-700 rounded-full">{s}</span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Languages</h3>
            <p className="text-sm text-gray-600">{volunteer.languagesSpoken.join(', ')}</p>
          </div>

          {volunteer.certifications.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Certifications</h3>
              <p className="text-sm text-gray-600">{volunteer.certifications.join(', ')}</p>
            </div>
          )}

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Availability</h3>
            <div className="space-y-1">
              {volunteer.availabilitySchedule.map((slot, i) => (
                <p key={i} className="text-sm text-gray-600">
                  {DAYS[slot.dayOfWeek]}: {slot.startHour}:00 – {slot.endHour}:00
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
