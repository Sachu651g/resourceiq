import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { fetchMatches } from '../store/slices/needsSlice';
import { dispatchVolunteer } from '../store/slices/volunteersSlice';
import { showToast } from '../store/slices/uiSlice';
import { MatchScoreCard } from '../components/volunteers/MatchScoreCard';
import { UrgencyBadge } from '../components/shared/UrgencyBadge';
import { CardSkeleton } from '../components/shared/LoadingSkeleton';
import { TaskWorkflowModal } from '../components/shared/TaskWorkflowModal';

export function MatchingPage() {
  const { needId } = useParams<{ needId: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { matchResults, loading, needs } = useSelector((state: RootState) => state.needs);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [activeTask, setActiveTask] = useState<{ taskId: string; volunteerId: string } | null>(null);

  const need = needs.find(n => n.id === needId);

  useEffect(() => {
    if (needId) dispatch(fetchMatches(needId));
  }, [needId, dispatch]);

  const handleDispatch = async (volunteerId: string) => {
    if (!needId) return;
    setDispatchingId(volunteerId);
    try {
      const result = await dispatch(dispatchVolunteer({ volunteerId, needId })).unwrap();
      dispatch(showToast({ type: 'success', message: 'Volunteer dispatched! Notification sent.' }));
      // Show task workflow modal for the newly created task
      setActiveTask({ taskId: result.taskId, volunteerId });
    } catch {
      // Error toast handled by interceptor
    } finally {
      setDispatchingId(null);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Task workflow modal */}
      {activeTask && (
        <TaskWorkflowModal
          taskId={activeTask.taskId}
          currentStatus="Assigned"
          volunteerId={activeTask.volunteerId}
          onClose={() => setActiveTask(null)}
          onSuccess={() => {
            setActiveTask(null);
            navigate('/needs');
          }}
        />
      )}

      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/needs')} className="text-gray-400 hover:text-gray-600 text-sm">
          ← Back to Needs
        </button>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Volunteer Matching</h1>
        {need && (
          <div className="mt-2 flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium text-gray-700">{need.category}</span>
            <UrgencyBadge score={need.urgencyScore} size="sm" />
            <span className="text-sm text-gray-500">{need.affectedPopulation} people affected</span>
          </div>
        )}
        {need && (
          <p className="mt-2 text-sm text-gray-600 max-w-2xl">{need.severityDescription}</p>
        )}
      </div>

      {loading.match ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
        </div>
      ) : matchResults?.noSuitableVolunteers ? (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-100">
          <p className="text-3xl mb-2">😔</p>
          <p className="font-medium text-gray-700">No suitable volunteers available</p>
          <p className="text-sm text-gray-400 mt-1">Try registering more volunteers with relevant skills</p>
        </div>
      ) : matchResults?.matches && matchResults.matches.length > 0 ? (
        <>
          <p className="text-sm text-gray-500">Top {matchResults.matches.length} matches ranked by composite score</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {matchResults.matches.map(match => (
              <MatchScoreCard
                key={match.volunteerId}
                match={match}
                onDispatch={handleDispatch}
                dispatching={dispatchingId === match.volunteerId}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-100">
          <p className="text-3xl mb-2">🔍</p>
          <p className="text-sm text-gray-400">Loading matches...</p>
        </div>
      )}
    </div>
  );
}
