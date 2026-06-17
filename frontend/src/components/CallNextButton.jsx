import { useRef, useState } from 'react';
import { api } from '../api/client';

export default function CallNextButton({ disabled, onSuccess, onError }) {
  const [loading, setLoading] = useState(false);
  const lockRef = useRef(false);

  async function handleClick() {
    if (lockRef.current || loading) return;

    lockRef.current = true;
    setLoading(true);
    onError?.(null);

    try {
      const state = await api.callNext();
      onSuccess?.(state);
    } catch (err) {
      onError?.(err.message);
    } finally {
      setLoading(false);
      setTimeout(() => {
        lockRef.current = false;
      }, 800);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || loading}
      className="btn-primary w-full py-4 text-base"
    >
      {loading ? 'Calling…' : 'Call Next Patient'}
    </button>
  );
}
