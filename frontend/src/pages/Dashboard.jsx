import { useState } from 'react';
import AddPatientForm from '../components/AddPatientForm';
import CallNextButton from '../components/CallNextButton';
import ConnectionBadge from '../components/ConnectionBadge';
import ConsultationSettings from '../components/ConsultationSettings';
import QueueTable from '../components/QueueTable';
import StatCard from '../components/StatCard';
import { useQueue } from '../hooks/useQueue';
import { formatToken } from '../utils/format';

export default function Dashboard() {
  const { queueState, loading, error, connected, reconnecting, setQueueState, setError } =
    useQueue();
  const [actionMessage, setActionMessage] = useState(null);

  const { current_patient, waiting_queue, stats } = queueState;
  const avgTime = stats.average_consultation_time;
  const canCallNext = current_patient != null || waiting_queue.length > 0;

  function handlePatientAdded(patient) {
    setActionMessage(`Added ${patient.patient_name} — Token ${formatToken(patient.token_number)}`);
    setTimeout(() => setActionMessage(null), 4000);
  }

  function handleCallNext(state) {
    setQueueState(state);
    const token = state.stats.current_token;
    setActionMessage(
      token
        ? `Now serving ${formatToken(token)}`
        : 'Consultation complete — queue is empty',
    );
    setTimeout(() => setActionMessage(null), 4000);
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-healthcare-200 border-t-healthcare-600" />
          <p className="mt-4 text-sm text-slate-500">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Receptionist Dashboard
          </h2>
          <p className="mt-1 text-slate-500">
            Manage the patient queue and call the next consultation.
          </p>
        </div>
        <ConnectionBadge connected={connected} reconnecting={reconnecting} />
      </div>

      {(error || actionMessage) && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            error
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {error || actionMessage}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Current Token"
          value={formatToken(stats.current_token)}
          subtext="Patient in consultation"
          accent="blue"
        />
        <StatCard
          label="Patients Waiting"
          value={stats.patients_waiting}
          subtext="In queue"
          accent="amber"
        />
        <StatCard
          label="Completed Today"
          value={stats.completed_today}
          subtext="Consultations finished"
          accent="green"
        />
        <StatCard
          label="Avg. Consultation"
          value={`${avgTime} min`}
          subtext="Per patient estimate"
          accent="slate"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <AddPatientForm onSuccess={handlePatientAdded} onError={setError} />
          <ConsultationSettings
            averageTime={avgTime}
            onUpdate={() => {}}
            onError={setError}
          />
          <div className="card">
            <h2 className="text-lg font-semibold text-slate-900">Queue Control</h2>
            <p className="mt-1 text-sm text-slate-500">
              Complete the current patient and call the next in line.
            </p>
            <div className="mt-5">
              <CallNextButton
                disabled={!canCallNext}
                onSuccess={handleCallNext}
                onError={setError}
              />
            </div>
            {!canCallNext && (
              <p className="mt-3 text-center text-xs text-slate-400">
                No patients in queue
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <QueueTable
            currentPatient={current_patient}
            waitingQueue={waiting_queue}
            avgTime={avgTime}
          />
        </div>
      </div>
    </div>
  );
}
