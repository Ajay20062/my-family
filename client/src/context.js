import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

// Loads a list and reloads it whenever the server says it changed.
export function useLive(resource) {
  const { socket } = useApp();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(
    () =>
      api(`/${resource}`)
        .then((data) => {
          setItems(data);
          setError('');
        })
        .catch((e) => setError(e.message)),
    [resource],
  );

  useEffect(() => {
    reload();
    if (!socket) return;
    const onChange = (name) => name === resource && reload();
    socket.on('changed', onChange);
    socket.on('connect', reload);
    return () => {
      socket.off('changed', onChange);
      socket.off('connect', reload);
    };
  }, [socket, resource, reload]);

  return { items: items || [], loading: items === null && !error, error, reload };
}

// Runs a change, shows any error, and refreshes the list.
export function useAction(reload) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await reload?.();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { run, error, busy };
}
