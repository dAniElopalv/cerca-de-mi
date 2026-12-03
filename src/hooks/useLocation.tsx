import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import type { Coordinates } from '@/types/place';

type LocationStatus = 'idle' | 'loading' | 'granted' | 'denied' | 'error';
type LocationState = {
  status: LocationStatus;
  coordinates: Coordinates | null;
  request: () => Promise<void>;
  clear: () => void;
};
const Context = createContext<LocationState | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LocationStatus>('idle');
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const generation = useRef(0);
  const requesting = useRef(false);
  const queryClient = useQueryClient();

  function clear() {
    generation.current += 1;
    setCoordinates(null);
    setStatus('idle');
    void queryClient.cancelQueries({ queryKey: ['live-places'] });
    void queryClient.cancelQueries({ queryKey: ['google-place'] });
    queryClient.removeQueries({ queryKey: ['live-places'] });
    queryClient.removeQueries({ queryKey: ['google-place'] });
  }

  async function request() {
    if (requesting.current) return;
    requesting.current = true;
    const current = ++generation.current;
    setStatus('loading');
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (current !== generation.current) return;
      if (permission.status !== 'granted') {
        setStatus('denied');
        return;
      }
      const result = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(() => reject(new Error('LOCATION_TIMEOUT')), 20000);
        }),
      ]);
      if (current !== generation.current) return;
      setCoordinates({ latitude: result.coords.latitude, longitude: result.coords.longitude });
      setStatus('granted');
    } catch {
      if (current === generation.current) setStatus('error');
    } finally {
      if (timeout) clearTimeout(timeout);
      requesting.current = false;
    }
  }

  return (
    <Context.Provider value={{ status, coordinates, request, clear }}>{children}</Context.Provider>
  );
}

export function useLocation() {
  const context = useContext(Context);
  if (!context) throw new Error('LocationProvider is required');
  return context;
}
