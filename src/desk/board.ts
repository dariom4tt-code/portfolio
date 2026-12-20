/*
 * Bacheca dell'indagine, appesa al muro dietro la scrivania.
 * Base: l'illustrazione della bacheca fornita da Dario (public/img/bacheca.webp, già con cornice, fili e puntine).
 * Sopra si aggiunge solo la scheda con nome e cognome (a sinistra) e la correzione della scritta del poster PUOK.
 * Coordinate in pixel dell'illustrazione (SRC.w × SRC.h). Le usano il disegno (textures.ts),
 * la bacheca 3D (world.ts) e le zone cliccabili sopra la bacheca (Contact).
 * Niente three.js qui: il modulo serve anche alla versione senza 3D.
 */
import { person } from '../data/site';

export const SRC = { src: '/img/bacheca.webp', w: 1432, h: 924 };
/** dimensioni della texture e della bacheca in 3D (stesse proporzioni dell'illustrazione) */
export const BOARD = { w: 2048, h: Math.round((2048 * SRC.h) / SRC.w), size: [186, (186 * SRC.h) / SRC.w] as [number, number] };

/** scheda del sospettato, sopra lo schizzo a sinistra */
export const DOSSIER = { cx: 160, cy: 420, w: 250, h: 290, rot: 0.035 };
/** la scritta del poster da correggere ("POOK" → "PUOK") */
export const POSTER_FIX = { x: 917, y: 523, w: 37, h: 23, rot: -0.03, fill: '#EC5B05', ink: '#FBE9CF', text: 'PUOK' };

interface Spot { href: string; label: string; box: [number, number, number, number]; ext?: boolean }
/** rettangoli nell'illustrazione: x1, y1, x2, y2 */
const BOXES = {
  suspect: [258, 160, 700, 748],
  viva: [806, 58, 1158, 313],
  casaVico: [1126, 305, 1390, 583],
  puok: [791, 491, 1053, 845],
  gelavi: [33, 621, 303, 843],
  email: [1078, 621, 1393, 698],
  linkedin: [1088, 713, 1231, 775],
  linktree: [1250, 713, 1395, 775],
} satisfies Record<string, [number, number, number, number]>;

/**
 * zone cliccabili, in frazioni della bacheca. LinkedIn e Linktree solo se il collegamento esiste nei dati:
 * finché manca, il cartellino resta disegnato ma non porta da nessuna parte.
 */
export function spots() {
  const l = person.links;
  const list: Spot[] = [
    { href: '#profilo', label: 'Chi sono', box: BOXES.suspect },
    { href: '#viva', label: 'VIVA Frame', box: BOXES.viva },
    { href: '#casa-vico', label: 'Casa Vico', box: BOXES.casaVico },
    { href: '#puok', label: 'PUOK', box: BOXES.puok },
    { href: '#quaderno', label: 'Gelavì', box: BOXES.gelavi },
    { href: `mailto:${person.email}`, label: person.email, box: BOXES.email },
  ];
  if (l.linkedin) list.push({ href: l.linkedin, label: 'LinkedIn', box: BOXES.linkedin, ext: true });
  if (l.linktree) list.push({ href: l.linktree, label: 'Linktree', box: BOXES.linktree, ext: true });
  return list.map(({ box: [x1, y1, x2, y2], ...s }) => ({ ...s, l: x1 / SRC.w, t: y1 / SRC.h, w: (x2 - x1) / SRC.w, h: (y2 - y1) / SRC.h }));
}
