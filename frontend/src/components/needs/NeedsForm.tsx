import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../../store';
import { createNeed } from '../../store/slices/needsSlice';
import { showToast } from '../../store/slices/uiSlice';
import { NeedCategory } from '../../types';

const CATEGORIES: NeedCategory[] = [
  'Food', 'Medical', 'Education', 'Shelter',
  'Mental Health', 'Infrastructure', 'Employment',
];

interface NeedsFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function NeedsForm({ onSuccess, onCancel }: NeedsFormProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [form, setForm] = useState({
    latitude: '',
    longitude: '',
    address: '',
    category: '' as NeedCategory | '',
    severityDescription: '',
    affectedPopulation: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.latitude || isNaN(Number(form.latitude))) e.latitude = 'Valid latitude required';
    if (!form.longitude || isNaN(Number(form.longitude))) e.longitude = 'Valid longitude required';
    if (!form.category) e.category = 'Category is required';
    if (!form.severityDescription || form.severityDescription.length < 10) e.severityDescription = 'Description must be at least 10 characters';
    if (!form.affectedPopulation || Number(form.affectedPopulation) < 1) e.affectedPopulation = 'Must be at least 1';
    return e;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      await dispatch(createNeed({
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        address: form.address || undefined,
        category: form.category as NeedCategory,
        severityDescription: form.severityDescription,
        affectedPopulation: Number(form.affectedPopulation),
      })).unwrap();
      dispatch(showToast({ type: 'success', message: 'Need created and queued for AI classification' }));
      onSuccess?.();
    } catch {
      // Error toast handled by axios interceptor
    } finally {
      setSubmitting(false);
    }
  };

  const field = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm(f => ({ ...f, [name]: e.target.value })),
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Latitude *</label>
          <input type="number" step="any" {...field('latitude')} className="input" placeholder="-90 to 90" />
          {errors.latitude && <p className="text-xs text-red-500 mt-1">{errors.latitude}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Longitude *</label>
          <input type="number" step="any" {...field('longitude')} className="input" placeholder="-180 to 180" />
          {errors.longitude && <p className="text-xs text-red-500 mt-1">{errors.longitude}</p>}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Address (optional)</label>
        <input type="text" {...field('address')} className="input" placeholder="Street address or landmark" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
        <select {...field('category')} className="input">
          <option value="">Select category...</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        {errors.category && <p className="text-xs text-red-500 mt-1">{errors.category}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Severity Description *</label>
        <textarea
          {...field('severityDescription')}
          rows={3}
          className="input resize-none"
          placeholder="Describe the community need in detail..."
        />
        {errors.severityDescription && <p className="text-xs text-red-500 mt-1">{errors.severityDescription}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Affected Population *</label>
        <input type="number" min="1" {...field('affectedPopulation')} className="input" placeholder="Number of people affected" />
        {errors.affectedPopulation && <p className="text-xs text-red-500 mt-1">{errors.affectedPopulation}</p>}
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={submitting} className="btn-primary flex-1">
          {submitting ? 'Creating...' : 'Create Need'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
