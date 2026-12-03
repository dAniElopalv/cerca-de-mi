import { useRef, useState } from 'react';
import { authErrorMessage } from './errors';

export function useAuthAction() {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(authErrorMessage(failure));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return { busy, error, setError, run };
}
