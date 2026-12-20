/*
 * Bacheca dell'indagine, appesa al muro dietro la scrivania: disposizione degli elementi.
 * Coordinate in pixel della texture (BOARD.w × BOARD.h). Le usano il disegno (textures.ts),
 * i fili e le puntine in 3D (world.ts) e le zone cliccabili sopra la bacheca (Contact).
 * Niente three.js qui: il modulo serve anche alla versione senza 3D.
 */
import { person } from '../data/site';

export const BOARD = { w: 2048, h: 1366, size: [150, 100] as [number, number] };

export interface Card { cx: number; cy: number; w: number; h: number; rot: number }
export type Pin = [number, number];

/** sospettato al centro, con la puntina sulla testa: ci arrivano tutti i fili */
export const SUSPECT: Card & { pin: Pin } = { cx: 860, cy: 650, w: 500, h: 690, rot: -0.03, pin: [870, 322] };
export const DOSSIER: Card & { pin: Pin } = { cx: 300, cy: 560, w: 410, h: 470, rot: 0.03, pin: [300, 338] };

/** progetti appesi: id del progetto, immagine e ritaglio (in frazioni dell'immagine), titolo sul cartellino */
export interface Clue extends Card { id: string; href: string; label: string; src: string; crop: [number, number, number, number]; pin: Pin }
export const CLUES: Clue[] = [
  { id: 'viva', href: '#viva', label: 'VIVA Frame', src: '/img/viva-stanza-foto.webp', crop: [0.12, 0, 0.76, 1], cx: 1570, cy: 340, w: 430, h: 300, rot: 0.04, pin: [1570, 206] },
  { id: 'puok', href: '#puok', label: 'PUOK', src: '/img/p/puok-08.jpg', crop: [0.04, 0.27, 0.28, 0.63], cx: 1360, cy: 900, w: 290, h: 380, rot: -0.035, pin: [1360, 726] },
  { id: 'casa-vico', href: '#casa-vico', label: 'Casa Vico', src: '/img/p/cv-11.jpg', crop: [0.58, 0.12, 0.34, 0.78], cx: 1790, cy: 800, w: 320, h: 420, rot: 0.035, pin: [1790, 605] },
  { id: 'gelavi', href: '#quaderno', label: 'Gelavì', src: '/img/p/gelavi-logo.jpg', crop: [0.12, 0.3, 0.76, 0.4], cx: 320, cy: 1110, w: 390, h: 290, rot: -0.04, pin: [320, 980] },
];

/** domande scritte a mano sui foglietti */
export const NOTES = [
  { text: 'Graphic design?', cx: 1880, cy: 560, w: 250, h: 150, rot: 0.06 },
  { text: 'Comunicazione digitale?', cx: 1250, cy: 590, w: 260, h: 160, rot: -0.05 },
  { text: 'Marketing?', cx: 600, cy: 1255, w: 250, h: 120, rot: 0.04 },
];

export const TITLE: Card = { cx: 640, cy: 150, w: 880, h: 132, rot: -0.025 };
export const STAMP = { cx: 1190, cy: 300, rot: -0.14 };
export const TOOLS = { names: [['Ps', 'Photoshop'], ['Ai', 'Illustrator'], ['Pr', 'Premiere Pro']] as [string, string][], x: 730, y: 1095, tile: 108, gap: 36 };

/** recapiti: la mail sempre, i profili solo se il collegamento esiste nei dati */
export interface Contact extends Card { kind: 'email' | 'linkedin' | 'linktree'; label: string; href: string; pin: Pin }
export function contacts(): Contact[] {
  const out: Contact[] = [{ kind: 'email', label: person.email, href: `mailto:${person.email}`, cx: 1660, cy: 1160, w: 620, h: 92, rot: -0.012, pin: [1660, 1122] }];
  const l = person.links;
  const row = [l.linkedin && { kind: 'linkedin' as const, label: 'LinkedIn', href: l.linkedin }, l.linktree && { kind: 'linktree' as const, label: 'Linktree', href: l.linktree }].filter(Boolean) as { kind: 'linkedin' | 'linktree'; label: string; href: string }[];
  row.forEach((r, i) => {
    const cx = row.length === 1 ? 1660 : 1500 + i * 320;
    out.push({ ...r, cx, cy: 1278, w: 270, h: 84, rot: i ? 0.02 : -0.02, pin: [cx, 1246] });
  });
  return out;
}

/** fili, nell'ordine in cui si tendono: prima i progetti verso il sospettato, per ultimo il sospettato verso la mail */
export function strings(): { from: Pin; to: Pin; main: boolean }[] {
  return [
    { from: DOSSIER.pin, to: SUSPECT.pin, main: false },
    ...CLUES.map((c) => ({ from: c.pin, to: SUSPECT.pin, main: false })),
    { from: SUSPECT.pin, to: contacts()[0].pin, main: true },
  ];
}

/** zone cliccabili, in frazioni della bacheca (rettangolo che contiene il cartoncino) */
export function spots() {
  const box = (c: Card) => ({ l: (c.cx - c.w / 2) / BOARD.w, t: (c.cy - c.h / 2) / BOARD.h, w: c.w / BOARD.w, h: c.h / BOARD.h });
  return [
    { href: '#profilo', label: 'Chi sono', ...box(SUSPECT) },
    ...CLUES.map((c) => ({ href: c.href, label: c.label, ...box(c) })),
    ...contacts().map((c) => ({ href: c.href, label: c.label, ext: c.kind !== 'email', ...box(c) })),
  ];
}
