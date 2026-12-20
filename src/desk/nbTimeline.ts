/*
 * Tempi del quaderno nel tratto della sua scena (avanzamento 0 → 1), condivisi tra la scrivania 3D
 * e i pulsanti "Precedente" / "Successivo": nessuna dipendenza da three.js.
 *   0.04 – 0.24  si apre la copertina (prima pagina: primo cliente)
 *   poi un giro di pagina per ogni cliente successivo
 */
import { notebook } from '../data/site';

export const NB_OPEN: [number, number] = [0.04, 0.24];
const FLIP = 0.16;

/** inizio del giro del foglio j (j ≥ 1) */
export const flipStart = (j: number) => NB_OPEN[1] + 0.76 * (j / notebook.length) - 0.06;
export const flipRange = (j: number): [number, number] => [flipStart(j), flipStart(j) + FLIP];

/** pagina mostrata a un certo avanzamento */
export function pageAt(p: number) {
  let page = 0;
  for (let j = 1; j < notebook.length; j++) if (p > flipStart(j) + FLIP / 2) page = j;
  return page;
}

/** avanzamento in cui la pagina è aperta e ferma: dove portano i pulsanti */
export const pageRest = (page: number) => (page === 0 ? NB_OPEN[1] + 0.06 : flipRange(page)[1] + 0.05);
