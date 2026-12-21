import { useSyncExternalStore } from 'react';
import { notebook } from '../data/site';

/*
 * Indice unico del quaderno sul telefono: lo condividono la scena (frecce e swipe), il lettore a schermo intero
 * e il quaderno 3D (evento desk:nbgo). Ogni richiesta sposta di una pagina sola, verso una pagina esistente.
 */
let page = 0;
const subs = new Set<() => void>();

export const nbPage = () => page;

export function setNbPage(to: number) {
  const p = Math.max(0, Math.min(notebook.length - 1, Math.round(to)));
  if (p === page) return false;
  page = p;
  subs.forEach((f) => f());
  dispatchEvent(new CustomEvent('desk:nbgo', { detail: p }));
  if (import.meta.env.DEV || (window as unknown as { __nbLog?: unknown[] }).__nbLog) {
    ((window as unknown as { __nbLog?: unknown[] }).__nbLog ??= []).push({ page: p, y: Math.round(scrollY), t: Math.round(performance.now()) });
  }
  return true;
}

export function useNbPage() {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => page);
}

/** un link verso un lavoro del quaderno (data-nbwork="climbcity"): prima di arrivare, si apre la sua pagina */
export function installNbLinks() {
  const on = (e: MouseEvent) => {
    const a = (e.target as Element).closest?.('[data-nbwork]') as HTMLElement | null;
    if (!a) return;
    const i = notebook.findIndex((w) => w.id === a.dataset.nbwork);
    if (i >= 0) setNbPage(i);
  };
  document.addEventListener('click', on, true);
  return () => document.removeEventListener('click', on, true);
}
