const API_BASE = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data;
}

export const api = {
  getQueue: () => request('/api/queue'),
  addPatient: (patientName) =>
    request('/api/patients', {
      method: 'POST',
      body: JSON.stringify({ patient_name: patientName }),
    }),
  callNext: () =>
    request('/api/queue/call-next', {
      method: 'POST',
    }),
  getSettings: () => request('/api/settings'),
  updateSettings: (averageConsultationTime) =>
    request('/api/settings', {
      method: 'PUT',
      body: JSON.stringify({ average_consultation_time: averageConsultationTime }),
    }),
  getPatientStatus: (tokenNumber) =>
    request(`/api/patients/${tokenNumber}/status`),
};
