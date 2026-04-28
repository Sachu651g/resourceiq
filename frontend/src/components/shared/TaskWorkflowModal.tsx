import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../../store';
import { showToast } from '../../store/slices/uiSlice';
import { updateTaskStatus, submitTaskRating } from '../../api/tasksApi';

interface TaskWorkflowModalProps {
  taskId: string;
  currentStatus: string;
  volunteerId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function TaskWorkflowModal({
  taskId,
  currentStatus,
  volunteerId,
  onClose,
  onSuccess,
}: TaskWorkflowModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [step, setStep] = useState<'status' | 'beneficiaries' | 'rating'>('status');
  const [beneficiaryCount, setBeneficiaryCount] = useState('');
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const nextStatus: Record<string, string> = {
    'Assigned': 'In Progress',
    'In Progress': 'Completed',
    'Completed': 'Verified',
  };

  const targetStatus = nextStatus[currentStatus];

  const handleStatusUpdate = async () => {
    if (targetStatus === 'Completed') {
      setStep('beneficiaries');
      return;
    }
    await submitStatusUpdate(targetStatus);
  };

  const handleBeneficiariesSubmit = async () => {
    const count = parseInt(beneficiaryCount);
    if (isNaN(count) || count < 0) {
      dispatch(showToast({ type: 'error', message: 'Enter a valid beneficiary count' }));
      return;
    }
    setLoading(true);
    try {
      await updateTaskStatus(taskId, 'Completed', count);
      dispatch(showToast({ type: 'success', message: 'Task marked as completed' }));
      setStep('rating');
    } catch {
      // Error toast handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  const handleRatingSubmit = async () => {
    if (rating === 0) {
      dispatch(showToast({ type: 'error', message: 'Please select a rating' }));
      return;
    }
    setLoading(true);
    try {
      await submitTaskRating(taskId, rating, notes || undefined);
      dispatch(showToast({ type: 'success', message: 'Rating submitted. Volunteer performance updated.' }));
      onSuccess();
    } catch {
      // Error toast handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  const submitStatusUpdate = async (status: string) => {
    setLoading(true);
    try {
      await updateTaskStatus(taskId, status);
      if (status === 'Verified') {
        dispatch(showToast({ type: 'success', message: 'Task verified. Activity feed updated.' }));
      } else {
        dispatch(showToast({ type: 'success', message: `Task updated to ${status}` }));
      }
      onSuccess();
    } catch {
      // Error toast handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        {step === 'status' && (
          <>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Update Task Status</h2>
            <p className="text-sm text-gray-500 mb-6">
              Move task from <span className="font-medium text-gray-700">{currentStatus}</span> to{' '}
              <span className="font-medium text-primary">{targetStatus}</span>?
            </p>
            <div className="flex gap-3">
              <button onClick={handleStatusUpdate} disabled={loading} className="btn-primary flex-1">
                {loading ? 'Updating...' : `Mark as ${targetStatus}`}
              </button>
              <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            </div>
          </>
        )}

        {step === 'beneficiaries' && (
          <>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Beneficiary Count</h2>
            <p className="text-sm text-gray-500 mb-4">How many people were helped by this task?</p>
            <input
              type="number"
              min="0"
              value={beneficiaryCount}
              onChange={e => setBeneficiaryCount(e.target.value)}
              className="input mb-4"
              placeholder="Number of people helped"
              autoFocus
            />
            <div className="flex gap-3">
              <button onClick={handleBeneficiariesSubmit} disabled={loading} className="btn-primary flex-1">
                {loading ? 'Saving...' : 'Complete Task'}
              </button>
              <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            </div>
          </>
        )}

        {step === 'rating' && (
          <>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Rate Volunteer</h2>
            <p className="text-sm text-gray-500 mb-4">How did the volunteer perform on this task?</p>
            <div className="flex gap-2 mb-4">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  className={`text-3xl transition-transform hover:scale-110 ${
                    star <= rating ? 'text-yellow-400' : 'text-gray-200'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Optional notes about the volunteer's performance..."
              rows={3}
              className="input resize-none mb-4"
            />
            <div className="flex gap-3">
              <button onClick={handleRatingSubmit} disabled={loading || rating === 0} className="btn-primary flex-1">
                {loading ? 'Submitting...' : 'Submit Rating'}
              </button>
              <button onClick={() => { onSuccess(); }} className="btn-secondary flex-1">Skip</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
