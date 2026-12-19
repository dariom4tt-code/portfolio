import { useSyncExternalStore } from 'react';

/** Stato di una media query. Cambia solo quando cambia la query (non a ogni scroll). */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = matchMedia(query);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}
