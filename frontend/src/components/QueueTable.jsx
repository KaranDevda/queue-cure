import { formatTime, formatToken } from '../utils/format';

export default function QueueTable({ currentPatient, waitingQueue, avgTime }) {
  const isEmpty = !currentPatient && waitingQueue.length === 0;

  if (isEmpty) {
    return (
      <div className="card flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-healthcare-50 text-2xl">
          ✓
        </div>
        <h3 className="text-lg font-semibold text-slate-900">Queue is empty</h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Add patients from the form to start building today&apos;s queue.
        </p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden p-0">
      <div className="border-b border-slate-100 px-6 py-4">
        <h2 className="text-lg font-semibold text-slate-900">Live Queue</h2>
        <p className="text-sm text-slate-500">FIFO order — first in, first served</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-6 py-3 font-medium">Token</th>
              <th className="px-6 py-3 font-medium">Patient</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium">Est. Wait</th>
              <th className="px-6 py-3 font-medium">Added</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {currentPatient && (
              <tr className="bg-healthcare-50/60">
                <td className="px-6 py-4 font-bold text-healthcare-700">
                  {formatToken(currentPatient.token_number)}
                </td>
                <td className="px-6 py-4 font-medium text-slate-900">
                  {currentPatient.patient_name}
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex rounded-full bg-healthcare-100 px-2.5 py-0.5 text-xs font-semibold text-healthcare-700">
                    In Consultation
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-500">—</td>
                <td className="px-6 py-4 text-slate-500">
                  {formatTime(currentPatient.created_at)}
                </td>
              </tr>
            )}
            {waitingQueue.map((patient, index) => (
              <tr key={patient.id} className="hover:bg-slate-50/50">
                <td className="px-6 py-4 font-semibold text-slate-700">
                  {formatToken(patient.token_number)}
                </td>
                <td className="px-6 py-4 text-slate-800">{patient.patient_name}</td>
                <td className="px-6 py-4">
                  <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    Waiting
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-600">
                  ~{(index + 1) * avgTime} min
                </td>
                <td className="px-6 py-4 text-slate-500">
                  {formatTime(patient.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
