import { useEffect, useRef } from 'react';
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
 */
export function DeskCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const html = document.documentElement;
    if (prefersReduced() || !webglOk()) { html.classList.add('flat'); return; }
    let stop: (() => void) | null = null, cancelled = false;
    import('./Desk').then(({ startDesk }) => {
      if (cancelled || !ref.current) return;
      stop = startDesk(ref.current);
      html.classList.add('has-3d');
    }).catch(() => html.classList.add('flat'));
    return () => { cancelled = true; stop?.(); html.classList.remove('has-3d'); };
  }, []);
  return <canvas className="desk" ref={ref} aria-hidden="true" />;
}
