import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function ConsultationSettings({ averageTime, onUpdate, onError }) {
  const [value, setValue] = useState(String(averageTime));
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValue(String(averageTime));
  }, [averageTime]);

  async function handleSubmit(e) {
    e.preventDefault();
    const minutes = parseInt(value, 10);
    if (Number.isNaN(minutes) || minutes < 1 || minutes > 120) {
      onError?.('Enter a value between 1 and 120 minutes.');
      return;
    }

    setLoading(true);
    setSaved(false);
    onError?.(null);

    try {
      await api.updateSettings(minutes);
      onUpdate?.(minutes);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      onError?.(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2 className="text-lg font-semibold text-slate-900">Consultation Settings</h2>
      <p className="mt-1 text-sm text-slate-500">
        Average time per patient — used for wait estimates.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 flex gap-3">
        <div className="flex-1">
          <label htmlFor="avg-time" className="mb-1.5 block text-sm font-medium text-slate-700">
            Avg. consultation (minutes)
          </label>
          <input
            id="avg-time"
            type="number"
            min={1}
            max={120}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="input-field"
            disabled={loading}
          />
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-secondary" disabled={loading}>
            {loading ? 'Saving…' : saved ? 'Saved ✓' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
