import { useSyncExternalStore } from 'react';

/** true quando la scrivania 3D è attiva (html.has-3d), aggiornato quando la classe cambia */
const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => mo.disconnect();
};
export const useHas3d = () => useSyncExternalStore(subscribe, () => document.documentElement.classList.contains('has-3d'), () => false);
/** true nella versione piatta (movimento ridotto o niente WebGL): html.flat */
export const useFlat = () => useSyncExternalStore(subscribe, () => document.documentElement.classList.contains('flat'), () => false);
