import { useEffect, useRef, useState } from 'react';
import { prefersReduced } from '../lib/gsap';

function webglOk() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

/**
 * Canvas della scrivania 3D, dietro alle scene. three.js si carica dopo la prima schermata (import dinamico).
 * Con movimento ridotto o senza WebGL non si carica nulla e restano le immagini HTML (html.flat).
 * Se il browser toglie il contesto WebGL (memoria della GPU, app in background sul telefono) la pagina passa alla
 * versione piatta invece di restare su una canvas nera; quando lo restituisce, la scrivania riparte su una canvas nuova.
 */
export function DeskCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [gen, setGen] = useState(0);
  useEffect(() => {
    const html = document.documentElement;
    if (prefersReduced() || !webglOk()) { html.classList.add('flat'); return; }
    const canvas = ref.current!;
    let stop: (() => void) | null = null, cancelled = false;
    // la pagina resta nella stessa scena mentre cambia versione (Stage)
    const hold = () => dispatchEvent(new Event('stage:hold'));
    const onLost = (e: Event) => {
      e.preventDefault();
      hold();
      stop?.(); stop = null;
      html.classList.remove('has-3d'); html.classList.add('flat');
    };
    const onRestored = () => { hold(); html.classList.remove('flat'); setGen((g) => g + 1); };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    import('./Desk').then(({ startDesk }) => {
      if (cancelled || !ref.current) return;
      stop = startDesk(ref.current);
      html.classList.add('has-3d');
    }).catch(() => html.classList.add('flat'));
    return () => {
      cancelled = true;
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      stop?.(); html.classList.remove('has-3d');
    };
  }, [gen]);
  return <canvas key={gen} className="desk" ref={ref} aria-hidden="true" />;
}
