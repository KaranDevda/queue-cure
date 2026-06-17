import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import ConnectionBadge from '../components/ConnectionBadge';
import { useSocket } from '../hooks/useSocket';
import { formatToken, formatWaitTime } from '../utils/format';

export default function WaitingRoom() {
  const [tokenInput, setTokenInput] = useState('');
  const [activeToken, setActiveToken] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState(null);

  const refreshStatus = useCallback(async (token) => {
    if (!token) return;
    try {
      const data = await api.getPatientStatus(token);
      setStatus(data);
      setError(null);
    } catch (err) {
      setError(err.message);
      setStatus(null);
    } finally {
      setInitialLoad(false);
    }
  }, []);

  const handleQueueUpdate = useCallback(() => {
    if (activeToken) {
      refreshStatus(activeToken);
    }
  }, [activeToken, refreshStatus]);

  const { connected, reconnecting } = useSocket(handleQueueUpdate);

  useEffect(() => {
    if (activeToken) {
      setLoading(true);
      refreshStatus(activeToken).finally(() => setLoading(false));
    }
  }, [activeToken, refreshStatus]);

  function handleLookup(e) {
    e.preventDefault();
    const token = parseInt(tokenInput, 10);
    if (Number.isNaN(token) || token < 1) {
      setError('Enter a valid token number.');
      return;
    }
    setError(null);
    setActiveToken(token);
  }

  const queueEmpty = status?.queue_empty;
  const currentToken = status?.current_token;
  const patient = status?.patient;
  const isYourTurn = patient?.status === 'in_consultation';
  const isCompleted = patient?.status === 'completed';

  if (initialLoad && !activeToken) {
    return (
      <div className="mx-auto max-w-2xl space-y-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Patient Waiting Room
          </h2>
          <p className="mt-2 text-slate-500">
            Enter your token number to see live wait updates.
          </p>
          <div className="mt-4 flex justify-center">
            <ConnectionBadge connected={connected} reconnecting={reconnecting} />
          </div>
        </div>

        <TokenLookupForm
          tokenInput={tokenInput}
          setTokenInput={setTokenInput}
          onSubmit={handleLookup}
          loading={loading}
          error={error}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Patient Waiting Room
        </h2>
        <p className="mt-2 text-slate-500">Live queue status — no refresh needed</p>
        <div className="mt-4 flex justify-center">
          <ConnectionBadge connected={connected} reconnecting={reconnecting} />
        </div>
      </div>

      <TokenLookupForm
        tokenInput={tokenInput}
        setTokenInput={setTokenInput}
        onSubmit={handleLookup}
        loading={loading}
        error={error}
      />

      {loading && activeToken && (
        <div className="flex justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-healthcare-200 border-t-healthcare-600" />
        </div>
      )}

      {!loading && status && (
        <div className="space-y-6">
          <div className="card text-center">
            <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
              Now Serving
            </p>
            <p className="mt-2 text-6xl font-bold text-healthcare-600">
              {queueEmpty ? '—' : formatToken(currentToken)}
            </p>
            {queueEmpty && (
              <p className="mt-2 text-sm text-slate-500">No patients in queue right now</p>
            )}
          </div>

          {patient && (
            <div
              className={`card border-2 ${
                isYourTurn
                  ? 'border-emerald-300 bg-emerald-50/50'
                  : isCompleted
                    ? 'border-slate-200 bg-slate-50'
                    : 'border-healthcare-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-500">Your Token</p>
                  <p className="text-3xl font-bold text-slate-900">
                    {formatToken(patient.token_number)}
                  </p>
                  <p className="mt-1 text-slate-600">{patient.patient_name}</p>
                </div>
                <StatusBadge status={patient.status} />
              </div>

              {!isCompleted && !isYourTurn && (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-white p-4 shadow-sm">
                    <p className="text-xs font-medium uppercase text-slate-400">
                      Patients Ahead
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {status.patients_ahead}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white p-4 shadow-sm">
                    <p className="text-xs font-medium uppercase text-slate-400">
                      Estimated Wait
                    </p>
                    <p className="mt-1 text-2xl font-bold text-healthcare-600">
                      {formatWaitTime(status.estimated_wait_minutes)}
                    </p>
                  </div>
                </div>
              )}

              {isYourTurn && (
                <div className="mt-6 rounded-xl bg-emerald-100 px-4 py-3 text-center text-sm font-semibold text-emerald-800">
                  Please proceed to the consultation room — it&apos;s your turn!
                </div>
              )}

              {isCompleted && (
                <div className="mt-6 rounded-xl bg-slate-100 px-4 py-3 text-center text-sm text-slate-600">
                  Your consultation is complete. Thank you for visiting.
                </div>
              )}
            </div>
          )}

          <p className="text-center text-xs text-slate-400">
            Estimates based on {status.average_consultation_time} min avg. consultation time
          </p>
        </div>
      )}
    </div>
  );
}

function TokenLookupForm({ tokenInput, setTokenInput, onSubmit, loading, error }) {
  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-md">
      <label htmlFor="token" className="mb-1.5 block text-sm font-medium text-slate-700">
        Your Token Number
      </label>
      <div className="flex gap-3">
        <input
          id="token"
          type="number"
          min={1}
          value={tokenInput}
          onChange={(e) => setTokenInput(e.target.value)}
          placeholder="e.g. 12"
          className="input-field"
          disabled={loading}
        />
        <button type="submit" className="btn-primary shrink-0" disabled={loading}>
          {loading ? '…' : 'Track'}
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </form>
  );
}

function StatusBadge({ status }) {
  const styles = {
    waiting: 'bg-amber-100 text-amber-700',
    in_consultation: 'bg-emerald-100 text-emerald-700',
    completed: 'bg-slate-100 text-slate-600',
  };

  const labels = {
    waiting: 'Waiting',
    in_consultation: 'Your Turn',
    completed: 'Completed',
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || styles.waiting}`}
    >
      {labels[status] || status}
    </span>
  );
}
