import { useState } from 'react';
import { api } from '../api/client';

export default function AddPatientForm({ onSuccess, onError }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [warning, setWarning] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setWarning('Please enter a patient name.');
      return;
    }

    setLoading(true);
    setWarning(null);
    onError?.(null);

    try {
      const patient = await api.addPatient(trimmed);
      setName('');
      onSuccess?.(patient);
    } catch (err) {
      const message = err.message || 'Failed to add patient.';
      if (message.includes('already in the queue')) {
        setWarning(message);
      } else {
        onError?.(message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2 className="text-lg font-semibold text-slate-900">Add Patient</h2>
      <p className="mt-1 text-sm text-slate-500">
        Register a new patient and auto-generate a token number.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="patient-name" className="mb-1.5 block text-sm font-medium text-slate-700">
            Patient Name
          </label>
          <input
            id="patient-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setWarning(null);
            }}
            placeholder="e.g. Jane Smith"
            className="input-field"
            disabled={loading}
            maxLength={100}
          />
        </div>

        {warning && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {warning}
          </div>
        )}

        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? 'Adding…' : 'Add to Queue'}
        </button>
      </form>
    </div>
  );
}
