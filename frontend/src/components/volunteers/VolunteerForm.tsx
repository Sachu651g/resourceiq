import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../../store';
import { createVolunteer } from '../../store/slices/volunteersSlice';
import { showToast } from '../../store/slices/uiSlice';
import { Skill } from '../../types';

const ALL_SKILLS: Skill[] = [
  'Medical', 'Teaching', 'Construction', 'Counseling',
  'Logistics', 'IT', 'Cooking', 'Driving', 'Translation', 'Administration',
];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface VolunteerFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function VolunteerForm({ onSuccess, onCancel }: VolunteerFormProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    latitude: '',
    longitude: '',
    address: '',
    languagesSpoken: '',
    certifications: '',
  });
  const [selectedSkills, setSelectedSkills] = useState<Skill[]>([]);
  const [availability, setAvailability] = useState<Array<{ dayOfWeek: number; startHour: number; endHour: number }>>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const toggleSkill = (skill: Skill) => {
    setSelectedSkills(prev =>
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    );
  };

  const addAvailability = () => {
    setAvailability(prev => [...prev, { dayOfWeek: 1, startHour: 9, endHour: 17 }]);
  };

  const updateAvailability = (index: number, field: string, value: number) => {
    setAvailability(prev => prev.map((slot, i) => i === index ? { ...slot, [field]: value } : slot));
  };

  const removeAvailability = (index: number) => {
    setAvailability(prev => prev.filter((_, i) => i !== index));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.fullName || form.fullName.length < 2) e.fullName = 'Full name required';
    if (!form.email || !form.email.includes('@')) e.email = 'Valid email required';
    if (!form.latitude || isNaN(Number(form.latitude))) e.latitude = 'Valid latitude required';
    if (!form.longitude || isNaN(Number(form.longitude))) e.longitude = 'Valid longitude required';
    if (selectedSkills.length === 0) e.skills = 'Select at least one skill';
    if (availability.length === 0) e.availability = 'Add at least one availability slot';
    if (!form.languagesSpoken) e.languagesSpoken = 'At least one language required';
    return e;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      await dispatch(createVolunteer({
        fullName: form.fullName,
        email: form.email,
        phoneNumber: form.phoneNumber || undefined,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        address: form.address || undefined,
        skills: selectedSkills,
        availabilitySchedule: availability,
        languagesSpoken: form.languagesSpoken.split(',').map(s => s.trim()).filter(Boolean),
        certifications: form.certifications ? form.certifications.split(',').map(s => s.trim()).filter(Boolean) : [],
      })).unwrap();
      dispatch(showToast({ type: 'success', message: 'Volunteer registered successfully' }));
      onSuccess?.();
    } catch {
      // Error toast handled by axios interceptor
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
          <input type="text" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} className="input" />
          {errors.fullName && <p className="text-xs text-red-500 mt-1">{errors.fullName}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
          <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="input" />
          {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Latitude *</label>
          <input type="number" step="any" value={form.latitude} onChange={e => setForm(f => ({ ...f, latitude: e.target.value }))} className="input" />
          {errors.latitude && <p className="text-xs text-red-500 mt-1">{errors.latitude}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Longitude *</label>
          <input type="number" step="any" value={form.longitude} onChange={e => setForm(f => ({ ...f, longitude: e.target.value }))} className="input" />
          {errors.longitude && <p className="text-xs text-red-500 mt-1">{errors.longitude}</p>}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Skills * (select all that apply)</label>
        <div className="flex flex-wrap gap-2">
          {ALL_SKILLS.map(skill => (
            <button
              key={skill}
              type="button"
              onClick={() => toggleSkill(skill)}
              className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                selectedSkills.includes(skill)
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-primary'
              }`}
            >
              {skill}
            </button>
          ))}
        </div>
        {errors.skills && <p className="text-xs text-red-500 mt-1">{errors.skills}</p>}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-gray-700">Availability *</label>
          <button type="button" onClick={addAvailability} className="text-xs text-primary hover:underline">+ Add slot</button>
        </div>
        {availability.map((slot, i) => (
          <div key={i} className="flex items-center gap-2 mb-2">
            <select value={slot.dayOfWeek} onChange={e => updateAvailability(i, 'dayOfWeek', Number(e.target.value))} className="input py-1 text-sm">
              {DAYS.map((d, idx) => <option key={idx} value={idx}>{d}</option>)}
            </select>
            <input type="number" min="0" max="23" value={slot.startHour} onChange={e => updateAvailability(i, 'startHour', Number(e.target.value))} className="input py-1 text-sm w-16" />
            <span className="text-gray-400 text-sm">to</span>
            <input type="number" min="0" max="23" value={slot.endHour} onChange={e => updateAvailability(i, 'endHour', Number(e.target.value))} className="input py-1 text-sm w-16" />
            <button type="button" onClick={() => removeAvailability(i)} className="text-red-400 hover:text-red-600 text-sm">✕</button>
          </div>
        ))}
        {errors.availability && <p className="text-xs text-red-500 mt-1">{errors.availability}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Languages Spoken * (comma-separated)</label>
        <input type="text" value={form.languagesSpoken} onChange={e => setForm(f => ({ ...f, languagesSpoken: e.target.value }))} className="input" placeholder="English, Spanish, French" />
        {errors.languagesSpoken && <p className="text-xs text-red-500 mt-1">{errors.languagesSpoken}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Certifications (comma-separated)</label>
        <input type="text" value={form.certifications} onChange={e => setForm(f => ({ ...f, certifications: e.target.value }))} className="input" placeholder="First Aid, CPR, etc." />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={submitting} className="btn-primary flex-1">
          {submitting ? 'Registering...' : 'Register Volunteer'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
        )}
      </div>
    </form>
  );
}
