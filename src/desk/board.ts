/*
 * Bacheca dell'indagine, appesa al muro dietro la scrivania: l'illustrazione «Bacheca 004» fornita da Dario
 * (3840 × 2560), ritagliata sul bordo esterno della cornice: la bacheca resta intera, senza il muro scuro
 * e l'alone verde dipinti intorno, che nella stanza 3D formavano un rettangolo di colore diverso.
 * In 3D si usa la versione da 2048 px; l'ingrandimento e la versione senza 3D caricano quella piena solo quando servono.
 * Coordinate in pixel dell'originale (SRC.w × SRC.h). Le usano la bacheca 3D (world.ts)
 * e le zone cliccabili sopra la bacheca (Contact).
 * Niente three.js qui: il modulo serve anche alla versione senza 3D.
 */
import { person } from '../data/site';

export const SRC = { src: '/img/bacheca-004-hd.webp', w: 3592, h: 2310 };
/** versione per la texture 3D e per la bacheca nella pagina senza 3D */
/** ritaglio dall'originale 3840 × 2560: angolo in alto a sinistra del bordo esterno della cornice */
const CROP = { x: 122, y: 116 };
export const TEX = { src: '/img/bacheca-004-2k.webp', w: 2048, h: 1317 };
/** dimensioni dell'immagine e della bacheca in 3D (84 cm di larghezza, stesse proporzioni dell'illustrazione) */
export const BOARD = { w: SRC.w, h: SRC.h, size: [84, (84 * SRC.h) / SRC.w] as [number, number] };

interface Spot { href: string; label: string; box: [number, number, number, number]; ext?: boolean }
/** rettangoli nell'illustrazione: x1, y1, x2, y2 (pixel dell'originale 3840 × 2560; CROP li riporta al ritaglio) */
const BOXES = {
  suspect: [780, 530, 1860, 1970],
  viva: [2140, 262, 3026, 906],
  casaVico: [2938, 890, 3606, 1574],
  puok: [2106, 1346, 2766, 2276],
  gelavi: [212, 1666, 770, 2228],
  email: [2824, 1674, 3606, 1868],
  linkedin: [2848, 1910, 3206, 2056],
  linktree: [3248, 1910, 3614, 2056],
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
  return list.map(({ box: [x1, y1, x2, y2], ...s }) => ({ ...s, l: (x1 - CROP.x) / SRC.w, t: (y1 - CROP.y) / SRC.h, w: (x2 - x1) / SRC.w, h: (y2 - y1) / SRC.h }));
}
