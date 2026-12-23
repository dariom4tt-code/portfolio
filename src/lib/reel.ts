/*
 * Sequenza a scatti nella TV di Darioflix (Reflecto, prova virtuale). Dal pacchetto Reflecto (reflecto.mjs),
 * adattata al sito: riceve solo il progresso 0–1 del progetto, calcolato dalla scena (nessun ascoltatore di scroll).
 * Gli strati restano fermi: sotto la foto intera (base), sopra uno dei look ritagliato su abiti, scarpe e miniature;
 * la copertina (locandina) apre e chiude. Il cambio è a scatti, avanti e indietro, senza tempi né animazioni.
 */
import type { DfReel } from '../data/site';

/**
 * passo per un progresso. even (telefono): sei stati di uguale lunghezza, ognuno 1/6 della distanza
 * (copertina, originale, ufficio, sport, sera, copertina); altrimenti le soglie di steps (desktop, invariato)
 */
export function reelIndex(reel: DfReel, progress: number, even = false) {
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  if (even) return Math.min(reel.steps.length - 1, Math.floor(p * reel.steps.length));
  return reel.steps.reduce((i, [start], j) => (p >= start ? j : i), 0);
}

/** mostra gli strati del passo per quel progresso; restituisce l'indice (lo stesso di prima: niente da scrivere) */
export function renderReel(root: HTMLElement, reel: DfReel, progress: number, even = false) {
  const i = reelIndex(reel, progress, even), key = reel.steps[i][1];
  if (root.dataset.step === String(i)) return i;
  root.dataset.step = String(i);
  root.dataset.look = key === 'cover' ? 'cover' : 'look';
  for (const img of root.querySelectorAll<HTMLElement>('[data-layer]')) {
    const l = img.dataset.layer;
    img.style.opacity = l === key || (key !== 'cover' && l === 'base') ? '1' : '0';
  }
  return i;
}

/* immagini scaricate e decodificate prima di arrivare al progetto; se una manca resta la locandina */
const cache = new Map<string, Promise<boolean>>();
export function preloadReel(reel: DfReel) {
  const key = reel.base;
  let p = cache.get(key);
  if (!p) {
    p = Promise.all([reel.base, ...reel.looks.map((l) => l.src)].map((src) => {
      const im = new Image();
      im.decoding = 'async';
      im.src = src;
      return im.decode();
    })).then(() => true, () => false);
    cache.set(key, p);
  }
  return p;
}
