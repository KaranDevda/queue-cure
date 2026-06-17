import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useSocket } from './useSocket';

const EMPTY_STATE = {
  current_patient: null,
  waiting_queue: [],
  settings: { average_consultation_time: 15 },
  stats: {
    current_token: null,
    patients_waiting: 0,
    completed_today: 0,
    average_consultation_time: 15,
  },
};

export function useQueue() {
  const [queueState, setQueueState] = useState(EMPTY_STATE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleQueueUpdate = useCallback((data) => {
    setQueueState(data);
    setLoading(false);
    setError(null);
  }, []);

  const { connected, reconnecting } = useSocket(handleQueueUpdate);

  useEffect(() => {
    api
      .getQueue()
      .then(handleQueueUpdate)
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [handleQueueUpdate]);

  return {
    queueState,
    loading,
    error,
    connected,
    reconnecting,
    setQueueState,
    setError,
  };
}
