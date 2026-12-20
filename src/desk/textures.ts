/*
 * Texture disegnate in codice (canvas 2D): niente immagini nuove da scaricare.
 * Copertine DVD della "collana", etichetta della cassetta scritta a mano, fascicolo, quaderno, schermi.
 * Le copertine servono anche all'HTML (scaffale senza 3D).
 */
import { person, profile, projects, videos, notebook, tools, board, type Project } from '../data/site';
import * as Board from './board';

const C = { base: '#0A0D0E', ink: '#F2F5F3', acc: '#A7E8A1', dim: 'rgba(242,245,243,.62)', cold: '#BFD8E6' };
const F = { h: '"Barlow Condensed", "Arial Narrow", sans-serif', b: 'Inter, system-ui, sans-serif', m: '"JetBrains Mono", ui-monospace, monospace', hand: '"Permanent Marker", cursive' };

let fontsReady: Promise<unknown> | null = null;
export function loadFonts() {
  fontsReady ??= Promise.all([
    document.fonts.load(`700 40px ${F.h}`), document.fonts.load(`600 40px ${F.h}`),
    document.fonts.load(`400 20px ${F.b}`), document.fonts.load(`600 20px ${F.b}`),
    document.fonts.load(`400 20px ${F.m}`), document.fonts.load(`500 20px ${F.m}`),
    document.fonts.load(`400 40px ${F.hand}`),
  ]).catch(() => undefined);
  return fontsReady;
}

const imgCache = new Map<string, Promise<HTMLImageElement | null>>();
export function loadImage(src: string) {
  if (!imgCache.has(src)) {
    imgCache.set(src, new Promise((res) => {
      const i = new Image();
      i.decoding = 'async';
      i.onload = () => res(i);
      i.onerror = () => res(null);
      i.src = src;
    }));
  }
  return imgCache.get(src)!;
}

export function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
}

/** disegna un'immagine come object-fit: cover nel rettangolo dato */
function cover(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, fx = 0.5, fy = 0.5) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s, sh = h / s;
  g.drawImage(img, (img.width - sw) * fx, (img.height - sh) * fy, sw, sh, x, y, w, h);
}

/** retino ordinato: quadrati in griglia, con intensità data da una funzione */
function halftone(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cell: number, color: string, amount: (u: number, v: number) => number) {
  g.fillStyle = color;
  for (let j = 0; j < h; j += cell) for (let i = 0; i < w; i += cell) {
    const a = amount(i / w, j / h);
    if (a <= 0.02) continue;
    const s = cell * Math.min(1, a) * 0.8;
    g.fillRect(x + i + (cell - s) / 2, y + j + (cell - s) / 2, s, s);
  }
}

/** testo su una riga ridotto finché entra nella larghezza */
function fit(g: CanvasRenderingContext2D, text: string, font: (px: number) => string, max: number, start: number) {
  let px = start;
  g.font = font(px);
  while (g.measureText(text).width > max && px > 10) { px -= 2; g.font = font(px); }
  return px;
}

function grain(g: CanvasRenderingContext2D, w: number, h: number, alpha: number) {
  const d = g.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 255 * alpha;
    d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n;
  }
  g.putImageData(d, 0, 0);
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/* ------------------------------------------------------------------ copertine DVD */

const coverCache = new Map<string, Promise<HTMLCanvasElement>>();

/** Copertina verticale 135:190, stessa grafica per tutta la collana. */
export function projectCover(p: Project): Promise<HTMLCanvasElement> {
  if (!coverCache.has(p.id)) coverCache.set(p.id, drawCover(p));
  return coverCache.get(p.id)!;
}

async function drawCover(p: Project) {
  await loadFonts();
  const W = 540, H = 760;
  const [c, g] = canvas(W, H);
  const n = projects.indexOf(p) + 1;
  const img = p.cover ? await loadImage(p.cover) : null;

  g.fillStyle = '#0E1416'; g.fillRect(0, 0, W, H);

  // fascia immagine: ritaglio verticale dell'immagine orizzontale del progetto
  const iy = 56, ih = 430;
  if (img) {
    cover(g, img, 0, iy, W, ih, 0.5, 0.45);
    const fade = g.createLinearGradient(0, iy, 0, iy + ih);
    fade.addColorStop(0, 'rgba(14,20,22,.35)'); fade.addColorStop(0.55, 'rgba(14,20,22,0)'); fade.addColorStop(1, 'rgba(14,20,22,1)');
    g.fillStyle = fade; g.fillRect(0, iy, W, ih);
  } else {
    // nessuna immagine: titolo come texture a retino
    halftone(g, 0, iy, W, ih, 12, 'rgba(167,232,161,.55)', (u, v) => 0.9 - Math.hypot(u - 0.55, v - 0.5) * 1.4);
    g.save(); g.globalAlpha = 0.12; g.fillStyle = C.ink;
    g.font = `700 210px ${F.h}`; g.textBaseline = 'middle';
    g.fillText(p.title.toUpperCase(), 20, iy + ih / 2); g.restore();
  }
  // retino sulla parte bassa dell'immagine
  halftone(g, 0, iy + ih - 150, W, 150, 9, 'rgba(10,13,14,.9)', (_u, v) => v * 1.1);

  // testata
  g.fillStyle = C.base; g.fillRect(0, 0, W, iy);
  g.fillStyle = C.acc; g.fillRect(28, 24, 10, 10);
  g.font = `500 15px ${F.m}`; g.fillStyle = C.ink; g.textBaseline = 'middle';
  g.fillText(`DM · FRAME ${pad2(n)}`, 48, 30);
  g.textAlign = 'right'; g.fillStyle = C.dim; g.fillText(p.year, W - 28, 30); g.textAlign = 'left';

  // titolo
  g.textBaseline = 'alphabetic';
  const words = p.title.toUpperCase();
  const px = fit(g, words, (s) => `700 ${s}px ${F.h}`, W - 56, 118);
  g.fillStyle = C.ink;
  g.fillText(words, 28, H - 150);
  g.fillStyle = C.acc; g.fillRect(28, H - 132, 64, 4);
  g.font = `500 17px ${F.m}`; g.fillStyle = C.dim;
  g.fillText(p.kind.toUpperCase(), 28, H - 98);
  g.fillText(p.context.toUpperCase().slice(0, 34), 28, H - 72);
  g.font = `500 64px ${F.m}`; g.fillStyle = 'rgba(167,232,161,.9)'; g.textAlign = 'right';
  g.fillText(pad2(n), W - 26, H - 160 - px * 0.78);
  g.textAlign = 'left';
  if (p.featured) {
    g.strokeStyle = C.acc; g.lineWidth = 2; g.strokeRect(W - 150, H - 46, 122, 26);
    g.font = `500 12px ${F.m}`; g.fillStyle = C.acc; g.fillText('IN EVIDENZA', W - 140, H - 28);
  }
  g.strokeStyle = 'rgba(242,245,243,.14)'; g.lineWidth = 2; g.strokeRect(1, 1, W - 2, H - 2);
  return c;
}

/** dorso: titolo in verticale */
export async function projectSpine(p: Project) {
  await loadFonts();
  // orizzontale: sulla faccia laterale della custodia la larghezza corre lungo il lato lungo
  const [c, g] = canvas(760, 64);
  g.fillStyle = '#121A1C'; g.fillRect(0, 0, 760, 64);
  g.fillStyle = p.featured ? C.acc : 'rgba(242,245,243,.3)'; g.fillRect(20, 22, 20, 20);
  g.font = `700 36px ${F.h}`; g.fillStyle = C.ink; g.textBaseline = 'middle';
  g.fillText(p.title.toUpperCase(), 60, 34);
  g.font = `500 18px ${F.m}`; g.fillStyle = C.dim; g.textAlign = 'right';
  g.fillText(pad2(projects.indexOf(p) + 1), 740, 34);
  return c;
}

/* ------------------------------------------------------------------ cassetta VHS */

/** faccia superiore della cassetta (18,7 × 10,3 cm): plastica nera, etichetta scritta a mano, finestre */
export async function cassetteTop() {
  await loadFonts();
  const W = 748, H = 412;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#141617'; g.fillRect(0, 0, W, H);
  grain(g, W, H, 0.05);
  // finestra delle bobine
  g.fillStyle = '#060708'; g.beginPath(); g.roundRect(W / 2 - 150, H - 150, 300, 92, 12); g.fill();
  for (const x of [W / 2 - 95, W / 2 + 95]) {
    g.fillStyle = '#2b2f31'; g.beginPath(); g.arc(x, H - 104, 34, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d9dcdc'; g.beginPath(); g.arc(x, H - 104, 13, 0, Math.PI * 2); g.fill();
  }
  // etichetta di carta
  const lx = 70, ly = 34, lw = W - 140, lh = 190;
  g.fillStyle = '#ECEDE6'; g.fillRect(lx, ly, lw, lh);
  g.strokeStyle = 'rgba(30,60,90,.22)'; g.lineWidth = 2;
  for (let y = ly + 70; y < ly + lh - 10; y += 36) { g.beginPath(); g.moveTo(lx + 14, y); g.lineTo(lx + lw - 14, y); g.stroke(); }
  g.fillStyle = '#C8352E'; g.fillRect(lx, ly, lw, 16);
  g.font = `500 15px ${F.m}`; g.fillStyle = '#5b6066'; g.fillText('VHS · E-180 · SP', lx + 16, ly + 42);
  // scritta a pennarello
  g.save(); g.translate(lx + 40, ly + 128); g.rotate(-0.035);
  g.font = `400 66px ${F.hand}`; g.fillStyle = '#16181c';
  g.fillText(videos[0].title, 0, 0);
  g.font = `400 26px ${F.hand}`; g.fillStyle = '#2b3b8f';
  g.fillText('backstage · shooting', 8, 44);
  g.restore();
  return c;
}

/** dorso lungo della cassetta, quello che si vede entrando nel lettore */
export async function cassetteSpine() {
  await loadFonts();
  const [c, g] = canvas(748, 100);
  g.fillStyle = '#141617'; g.fillRect(0, 0, 748, 100);
  g.fillStyle = '#ECEDE6'; g.fillRect(60, 18, 628, 64);
  g.save(); g.translate(84, 66); g.rotate(-0.02);
  g.font = `400 40px ${F.hand}`; g.fillStyle = '#16181c'; g.fillText(videos[0].title, 0, 0);
  g.restore();
  return c;
}

/* ------------------------------------------------------------------ fascicolo */

/** fascicolo aperto visto dall'alto: foto con graffetta a sinistra, scheda dati a destra */
export async function folderTexture() {
  await loadFonts();
  const W = 1200, H = 820;
  const [c, g] = canvas(W, H);
  const photo = await loadImage(person.portrait.src);
  // cartellina
  g.fillStyle = '#B9C4BF'; g.fillRect(0, 0, W, H);
  grain(g, W, H, 0.04);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(W / 2 - 3, 0, 6, H);
  // foglio dati a destra
  const sx = W / 2 + 40, sy = 46, sw = W / 2 - 90, sh = H - 90;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(sx + 8, sy + 10, sw, sh);
  g.fillStyle = '#F1F3EF'; g.fillRect(sx, sy, sw, sh);
  g.fillStyle = '#14201B';
  g.font = `500 16px ${F.m}`; g.fillText('SCHEDA · PORTFOLIO ' + person.year, sx + 34, sy + 52);
  g.fillStyle = '#2f7a3a'; g.fillRect(sx + 34, sy + 66, 60, 4);
  g.fillStyle = '#14201B'; g.font = `700 72px ${F.h}`;
  g.fillText(person.first.toUpperCase(), sx + 34, sy + 150); g.fillText(person.last.toUpperCase(), sx + 34, sy + 214);
  g.font = `600 22px ${F.b}`; g.fillStyle = '#2f5a3f';
  wrap(g, person.role, sx + 34, sy + 262, sw - 68, 28);
  g.font = `500 15px ${F.m}`; g.fillStyle = '#4A5A53';
  let y = sy + 340;
  g.fillText('CITTÀ ........ ' + person.city.toUpperCase(), sx + 34, y); y += 34;
  for (const s of profile.path.slice(0, 4)) {
    g.fillStyle = '#4A5A53'; g.font = `500 14px ${F.m}`;
    g.fillText(s.when, sx + 34, y);
    g.fillStyle = '#14201B'; g.font = `600 18px ${F.b}`;
    g.fillText(s.where, sx + 140, y);
    y += 40;
  }
  // timbro
  g.save(); g.translate(sx + sw - 150, sy + sh - 90); g.rotate(-0.16);
  g.strokeStyle = 'rgba(47,122,58,.75)'; g.lineWidth = 4; g.strokeRect(-90, -30, 180, 60);
  g.font = `500 18px ${F.m}`; g.fillStyle = 'rgba(47,122,58,.85)'; g.textAlign = 'center'; g.fillText('CHI SONO', 0, 7);
  g.restore();
  // foto a sinistra, leggermente ruotata, con graffetta
  g.save(); g.translate(W / 4 + 10, H / 2 + 6); g.rotate(-0.05);
  const pw = 400, ph = 520;
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-pw / 2 + 10, -ph / 2 + 12, pw, ph);
  g.fillStyle = '#F4F5F1'; g.fillRect(-pw / 2, -ph / 2, pw, ph);
  if (photo) { g.filter = 'grayscale(1) contrast(1.08)'; cover(g, photo, -pw / 2 + 18, -ph / 2 + 18, pw - 36, ph - 90, 0.5, 0.3); g.filter = 'none'; }
  g.font = `400 30px ${F.hand}`; g.fillStyle = '#1c2430'; g.fillText(person.name, -pw / 2 + 26, ph / 2 - 26);
  // graffetta
  g.strokeStyle = '#9AA6AB'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.roundRect(-40, -ph / 2 - 30, 44, 110, 22); g.stroke();
  g.beginPath(); g.roundRect(-30, -ph / 2 - 14, 26, 80, 13); g.stroke();
  g.restore();
  return c;
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  let line = '';
  for (const w of text.split(' ')) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > max && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t;
  }
  if (line) g.fillText(line, x, y);
  return y;
}

/* ------------------------------------------------------------------ quaderno */

export async function notebookCover() {
  await loadFonts();
  const W = 640, H = 860;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#22302B'; g.fillRect(0, 0, W, H);
  grain(g, W, H, 0.05);
  halftone(g, 0, 0, W, H, 14, 'rgba(167,232,161,.10)', (u, v) => (u + v) * 0.6 - 0.25);
  // etichetta adesiva
  g.save(); g.translate(W / 2, H * 0.42); g.rotate(0.025);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-206, -106, 420, 228);
  g.fillStyle = '#EEF1EC'; g.fillRect(-210, -114, 420, 228);
  g.font = `400 70px ${F.hand}`; g.fillStyle = '#14201B'; g.textAlign = 'center';
  g.fillText('Quaderno', 0, -6);
  g.font = `400 30px ${F.hand}`; g.fillStyle = '#2b3b8f';
  g.fillText('lavori per clienti', 0, 52);
  g.restore();
  g.font = `500 18px ${F.m}`; g.fillStyle = 'rgba(242,245,243,.6)'; g.textAlign = 'left';
  g.fillText(notebook.map((n) => n.title.toUpperCase()).join(' · '), 46, H - 54);
  // fori della spirale
  for (let y = 40; y < H - 20; y += 46) { g.fillStyle = '#0A0D0E'; g.beginPath(); g.arc(30, y, 7, 0, Math.PI * 2); g.fill(); }
  return c;
}

/* ------------------------------------------------------------------ pagine del quaderno */

type NbItem = (typeof notebook)[number];
export const PAGE = { w: 1024, h: 1378 };
const PAPER = '#E9ECE6', INK = '#14201B', INK_SOFT = '#4a5a54', GREEN = '#2f7a3a';

function paper(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(20,32,27,.07)'; g.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y <= H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  grain(g, W, H, 0.025);
}

/** pagina di testo: cliente, titolo, idea, contributo, colori del logo */
export async function notebookTextPage(p: NbItem, n: number) {
  await loadFonts();
  const { w: W, h: H } = PAGE;
  const [c, g] = canvas(W, H);
  paper(g, W, H);
  const x = 96, max = W - x - 80;
  g.textBaseline = 'alphabetic';
  g.font = `500 26px ${F.m}`; g.fillStyle = GREEN;
  let y = wrap(g, `${pad2(n + 1)} · ${p.client.toUpperCase()}`, x, 150, max, 36);
  const px = fit(g, p.title.toUpperCase(), (v) => `700 ${v}px ${F.h}`, max, 190);
  y += px * 0.95 + 20;
  g.fillStyle = INK; g.fillText(p.title.toUpperCase(), x, y);
  g.font = `400 38px ${F.b}`; g.fillStyle = INK;
  y = wrap(g, p.idea, x, y + 82, max, 54);
  g.font = `500 24px ${F.m}`; g.fillStyle = GREEN;
  g.fillText('IL MIO LAVORO', x, y + 88);
  g.font = `400 36px ${F.b}`; g.fillStyle = INK_SOFT;
  wrap(g, p.contribution, x, y + 136, max, 50);
  // colori del logo in fondo alla pagina
  const cy = H - 190;
  g.font = `500 24px ${F.m}`; g.fillStyle = INK_SOFT;
  g.fillText('COLORI DEL LOGO', x, cy - 50);
  let cx = x;
  for (const col of p.colors) {
    g.beginPath(); g.arc(cx + 34, cy + 30, 34, 0, Math.PI * 2);
    g.fillStyle = col.hex; g.fill();
    g.strokeStyle = 'rgba(20,32,27,.3)'; g.lineWidth = 2; g.stroke();
    g.font = `600 30px ${F.b}`; g.fillStyle = INK; g.fillText(col.name, cx + 84, cy + 28);
    g.font = `500 20px ${F.m}`; g.fillStyle = INK_SOFT; g.fillText(col.hex, cx + 84, cy + 56);
    cx += 84 + Math.max(g.measureText(col.hex).width, 120) + 70;
  }
  return c;
}

/** immagine incollata sulla pagina, con un pezzo di nastro adesivo */
function pasted(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, tilt: number) {
  const s = Math.min(w / img.width, h / img.height);
  const iw = img.width * s, ih = img.height * s;
  g.save();
  g.translate(x + w / 2, y + h / 2); g.rotate(tilt);
  g.shadowColor = 'rgba(20,32,27,.35)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  g.fillStyle = '#fff'; g.fillRect(-iw / 2 - 10, -ih / 2 - 10, iw + 20, ih + 20);
  g.shadowColor = 'transparent';
  g.drawImage(img, -iw / 2, -ih / 2, iw, ih);
  g.fillStyle = 'rgba(214,222,205,.78)';
  g.rotate(-0.08); g.fillRect(-60, -ih / 2 - 26, 120, 34);
  g.restore();
}

/** pagina delle immagini: logo grande a sinistra, lavori a destra (o solo il logo) */
export async function notebookVisualPage(p: NbItem) {
  await loadFonts();
  const { w: W, h: H } = PAGE;
  const [c, g] = canvas(W, H);
  paper(g, W, H);
  const imgs = await Promise.all(p.shots.map((s) => loadImage(s.src)));
  const m = 90;
  if (imgs.length === 1) {
    if (imgs[0]) pasted(g, imgs[0], m + 30, 220, W - 2 * m - 60, H - 520, -0.015);
  } else {
    const [logo, ...rest] = imgs;
    if (logo) pasted(g, logo, m, 140, W - 2 * m, 470, -0.02);
    const cw = (W - 2 * m - 40) / Math.max(1, rest.length);
    rest.forEach((im, i) => { if (im) pasted(g, im, m + i * (cw + 40), 690, cw, H - 690 - 110, i % 2 ? 0.025 : -0.018); });
  }
  return c;
}

export async function notebookBlankPage() {
  const { w: W, h: H } = PAGE;
  const [c, g] = canvas(W, H);
  paper(g, W, H);
  return c;
}

/* ------------------------------------------------------------------ monitor CRT: i complici digitali */

/** sigla da due lettere per la tessera di un programma (non è il logo del programma) */
function initials(name: string) {
  const w = name.replace(/[^A-Za-zÀ-ú ]/g, '').split(/\s+/).filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).replace(/^(.)(.)$/, (_, a: string, b: string) => a.toUpperCase() + b.toLowerCase());
}

/** tempi dello schermo nel tratto del curriculum (0 → 1): caricamento, poi una pagina per tipo di programma */
export const MONITOR = { load: [0.04, 0.26] as [number, number], pages: [0.3, 0.97] as [number, number] };

/**
 * Schermo del monitor, disegnato a ogni passo dello scroll:
 * prima il prompt che carica i "complici digitali", poi una pagina per ogni tipo di programma,
 * con le tessere che compaiono una alla volta.
 */
export class MonitorScreen {
  readonly canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private count = tools.reduce((n, t) => n + t.items.length, 0);
  constructor() { [this.canvas, this.g] = canvas(800, 600); }

  draw(p: number) {
    const { g } = this, W = 800, H = 600;
    const bg = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.7);
    bg.addColorStop(0, '#0d2014'); bg.addColorStop(1, '#030806');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = C.acc; g.shadowColor = C.acc; g.shadowBlur = 8;
    const [l0, l1] = MONITOR.load, [p0, p1] = MONITOR.pages;
    const load = Math.min(1, Math.max(0, (p - l0) / (l1 - l0)));
    if (p < p0) {
      g.font = `500 26px ${F.m}`;
      const cmd = 'C:\\PORTFOLIO> apri complici_digitali';
      g.fillText(cmd.slice(0, Math.round(cmd.length * Math.min(1, 0.35 + p / l0))), 40, 70);
      g.fillText(person.name.toUpperCase(), 40, 140);
      g.fillStyle = 'rgba(167,232,161,.7)';
      g.fillText(`${this.count} programmi · ${tools.length} tipi`, 40, 176);
      g.fillStyle = C.acc;
      g.fillText('CARICAMENTO', 40, 280);
      g.strokeStyle = C.acc; g.lineWidth = 2; g.strokeRect(40, 300, W - 80, 36);
      const cells = 30, cw = (W - 92) / cells;
      for (let i = 0; i < Math.round(cells * load); i++) g.fillRect(46 + i * cw, 306, cw - 4, 24);
      g.fillText(`${Math.round(load * 100)}%`, 40, 386);
      g.fillRect(40, 420, 16, 26);
    } else {
      const span = (p1 - p0) / tools.length;
      const idx = Math.min(tools.length - 1, Math.floor((p - p0) / span));
      const local = Math.min(1, (p - p0 - idx * span) / span);
      const group = tools[idx];
      // intestazione: tipo di programma e pagina
      g.font = `600 22px ${F.m}`;
      g.fillText('> COMPLICI DIGITALI', 36, 48);
      g.textAlign = 'right'; g.fillStyle = 'rgba(167,232,161,.75)';
      g.fillText(`PAGINA ${idx + 1}/${tools.length}`, W - 36, 48);
      g.textAlign = 'left'; g.fillStyle = C.acc;
      g.font = `700 54px ${F.h}`;
      g.fillText(group.group.toUpperCase(), 36, 112);
      g.fillRect(36, 128, 64, 4);
      // tessere: compaiono nella prima metà della pagina
      const n = group.items.length, cols = Math.min(3, n), rows = Math.ceil(n / cols);
      const gap = 18, tw = Math.min(220, (W - 72 - gap * (cols - 1)) / cols), th = rows > 1 ? 150 : 190;
      const gx = (W - (cols * tw + gap * (cols - 1))) / 2, gy = 160 + (rows > 1 ? 0 : 40);
      const shown = Math.ceil(n * Math.min(1, local / 0.45));
      group.items.forEach((name, i) => {
        if (i >= shown) return;
        const x = gx + (i % cols) * (tw + gap), y = gy + Math.floor(i / cols) * (th + gap);
        g.shadowBlur = 0;
        g.strokeStyle = 'rgba(167,232,161,.6)'; g.lineWidth = 2; g.strokeRect(x, y, tw, th);
        g.fillStyle = 'rgba(167,232,161,.12)'; g.fillRect(x, y, tw, th);
        g.shadowBlur = 8; g.fillStyle = C.acc; g.textAlign = 'center';
        g.font = `700 ${th > 160 ? 76 : 62}px ${F.h}`;
        g.fillText(initials(name), x + tw / 2, y + th * 0.56);
        fit(g, name, (v) => `500 ${v}px ${F.m}`, tw - 18, 19);
        g.fillText(name, x + tw / 2, y + th - 20);
        g.textAlign = 'left';
      });
      // indicatore delle pagine
      g.shadowBlur = 0;
      tools.forEach((_, i) => {
        g.fillStyle = i === idx ? C.acc : 'rgba(167,232,161,.25)';
        g.fillRect(W / 2 - tools.length * 14 + i * 28, H - 40, 18, 6);
      });
      // cambio pagina: una banda luminosa scende sullo schermo
      if (local < 0.12 && idx > 0) {
        const y = (local / 0.12) * H;
        const band = g.createLinearGradient(0, y - 60, 0, y);
        band.addColorStop(0, 'rgba(167,232,161,0)'); band.addColorStop(1, 'rgba(167,232,161,.35)');
        g.fillStyle = band; g.fillRect(0, y - 60, W, 60);
      }
    }
    g.shadowBlur = 0;
    for (let y = 0; y < H; y += 4) { g.fillStyle = 'rgba(0,0,0,.26)'; g.fillRect(0, y, W, 2); }
  }
}

/* ------------------------------------------------------------------ superfici */

export function deskTexture() {
  const W = 1024, H = 512;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#1A2023'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * H;
    g.strokeStyle = `rgba(${Math.random() > 0.5 ? '255,255,255' : '0,0,0'},${0.015 + Math.random() * 0.03})`;
    g.lineWidth = 1 + Math.random() * 3;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= W; x += 64) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 3);
    g.stroke();
  }
  grain(g, W, H, 0.035);
  return c;
}

/** muro a retino: punti verdi più fitti a destra (dietro la custodia), appena accennati dietro il testo */
export function wallTexture() {
  const W = 1024, H = 640;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#0B1011'; g.fillRect(0, 0, W, H);
  halftone(g, 0, 0, W, H, 10, 'rgba(167,232,161,.55)', (u, v) => Math.max(0.16, 0.62 - Math.hypot((u - 0.68) * 1.5, (v - 0.52) * 1.2)));
  halftone(g, 0, 0, W, H, 14, 'rgba(242,245,243,.05)', (u) => u * 0.8);
  return c;
}

export function backdropTexture() {
  const W = 1024, H = 512;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#0A0D0E'; g.fillRect(0, 0, W, H);
  halftone(g, 0, 0, W, H, 12, 'rgba(167,232,161,.1)', (u, v) => 0.5 - Math.hypot((u - 0.32) * 1.6, (v - 0.55) * 1.4));
  return c;
}

/* ------------------------------------------------------------------ schermo TV (animato) */

export class TvScreen {
  readonly canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private noise: HTMLCanvasElement;
  private poster: HTMLImageElement | null = null;
  constructor() {
    [this.canvas, this.g] = canvas(512, 384);
    const [n] = canvas(128, 96);
    this.noise = n;
    void loadImage(videos[0].poster.src).then((i) => { this.poster = i; });
    void loadFonts();
  }
  /** on: 0 spento → 1 acceso; static: intensità del disturbo; playing: player sopra, schermo scuro */
  draw(on: number, stat: number, playing: boolean, t: number) {
    const { g } = this, W = 512, H = 384;
    g.fillStyle = '#050708'; g.fillRect(0, 0, W, H);
    if (playing) return;
    if (on > 0) {
      // l'immagine si apre da una riga orizzontale
      const open = Math.min(1, on * 1.4);
      const h = Math.max(2, H * open);
      g.save(); g.beginPath(); g.rect(0, (H - h) / 2, W, h); g.clip();
      if (this.poster && on > 0.5) {
        g.globalAlpha = Math.min(1, (on - 0.5) * 3);
        cover(g, this.poster, 0, 0, W, H);
        g.globalAlpha = 1;
      }
      if (stat > 0.01) {
        const ng = this.noise.getContext('2d')!;
        const d = ng.createImageData(128, 96);
        for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
        ng.putImageData(d, 0, 0);
        g.globalAlpha = stat; g.imageSmoothingEnabled = false;
        g.drawImage(this.noise, 0, 0, W, H);
        g.globalAlpha = 1;
      }
      for (let y = 0; y < H; y += 3) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, y, W, 1); }
      if (on > 0.9) {
        g.font = `500 18px ${F.m}`; g.fillStyle = C.acc; g.shadowColor = C.acc; g.shadowBlur = 6;
        g.fillText('CH 03 · VHS', 22, 36);
        if (Math.floor(t * 1.4) % 2 === 0) g.fillText('▶ PLAY', W - 110, 36);
        g.shadowBlur = 0;
      }
      g.restore();
      if (open < 1) { g.fillStyle = 'rgba(230,255,235,.9)'; g.fillRect(0, H / 2 - 1, W, 2); }
    }
    // riflesso sul vetro
    const r = g.createLinearGradient(0, 0, W, H);
    r.addColorStop(0, 'rgba(191,216,230,.10)'); r.addColorStop(0.4, 'rgba(191,216,230,0)');
    g.fillStyle = r; g.fillRect(0, 0, W, H);
  }
}

export function vcrDisplay(text: string, on: boolean) {
  const [c, g] = canvas(256, 64);
  g.fillStyle = '#050706'; g.fillRect(0, 0, 256, 64);
  g.font = `500 26px ${F.m}`; g.fillStyle = on ? C.acc : 'rgba(167,232,161,.25)';
  g.shadowColor = C.acc; g.shadowBlur = on ? 8 : 0;
  g.fillText(text, 16, 42);
  return c;
}

/* ------------------------------------------------------------------ bacheca dell'indagine */

const boardCache: { p: Promise<HTMLCanvasElement> | null } = { p: null };

/** cartoncino ruotato con ombra: il disegno avviene nel sistema del cartoncino, centrato */
function card(g: CanvasRenderingContext2D, c: Board.Card, fill: string, draw: (w: number, h: number) => void) {
  g.save();
  g.translate(c.cx, c.cy); g.rotate(c.rot);
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 26; g.shadowOffsetX = 8; g.shadowOffsetY = 14;
  g.fillStyle = fill; g.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
  g.shadowColor = 'transparent';
  draw(c.w, c.h);
  g.restore();
}
/** ritaglio di un'immagine (frazioni x, y, larghezza, altezza) disegnato come cover nel rettangolo */
function crop(g: CanvasRenderingContext2D, img: HTMLImageElement, cr: [number, number, number, number], x: number, y: number, w: number, h: number) {
  let sx = cr[0] * img.width, sy = cr[1] * img.height, sw = cr[2] * img.width, sh = cr[3] * img.height;
  const k = w / h;
  if (sw / sh > k) { const n = sh * k; sx += (sw - n) / 2; sw = n; } else { const n = sw / k; sy += (sh - n) / 2; sh = n; }
  g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
/** ombra della puntina: le puntine vere sono in 3D */
function pinShadow(g: CanvasRenderingContext2D, [x, y]: Board.Pin) {
  const r = g.createRadialGradient(x + 7, y + 9, 2, x + 7, y + 9, 22);
  r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(x - 20, y - 16, 54, 54);
}
function tape(g: CanvasRenderingContext2D, x: number, y: number, w: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = 'rgba(214,222,205,.72)'; g.fillRect(-w / 2, -18, w, 36);
  g.restore();
}

/**
 * La bacheca: fondo scuro come la stanza (retino verde, grana), al centro la foto del "sospettato",
 * intorno i progetti con il cartellino, le domande scritte a mano, il timbro e i recapiti.
 * I fili sono in 3D (si tendono scorrendo); qui restano solo le ombre delle puntine.
 */
export function boardTexture() {
  boardCache.p ??= (async () => {
    await loadFonts();
    const { w: W, h: H } = Board.BOARD;
    const [c, g] = canvas(W, H);
    const [photo, ...clueImgs] = await Promise.all([loadImage(person.portrait.src), ...Board.CLUES.map((k) => loadImage(k.src))]);

    // fondo: pannello scuro con grana e retino che si infittisce verso gli angoli
    g.fillStyle = '#121A1B'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(242,245,243,.035)' : 'rgba(0,0,0,.18)';
      g.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 5, 2 + Math.random() * 3);
    }
    halftone(g, 0, 0, W, H, 22, 'rgba(167,232,161,.10)', (u, v) => Math.max(0, Math.hypot(u - 0.5, v - 0.5) * 1.5 - 0.32));
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.66);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    grain(g, W, H, 0.03);

    // titolo
    card(g, Board.TITLE, '#E9ECE6', (w) => {
      g.fillStyle = INK; g.textBaseline = 'middle';
      const px = fit(g, board.title.toUpperCase(), (s) => `400 ${s}px ${F.hand}`, w - 90, 62);
      g.fillText(board.title.toUpperCase(), -w / 2 + 44, -6);
      g.strokeStyle = C.acc; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-w / 2 + 160, px * 0.62); g.quadraticCurveTo(0, px * 0.5, w / 2 - 300, px * 0.66); g.stroke();
      g.textBaseline = 'alphabetic';
    });
    tape(g, Board.TITLE.cx - Board.TITLE.w / 2 + 20, Board.TITLE.cy - Board.TITLE.h / 2 + 4, 120, -0.6);
    tape(g, Board.TITLE.cx + Board.TITLE.w / 2 - 20, Board.TITLE.cy - Board.TITLE.h / 2 + 4, 120, 0.6);

    // timbro
    g.save(); g.translate(Board.STAMP.cx, Board.STAMP.cy); g.rotate(Board.STAMP.rot);
    g.strokeStyle = C.acc; g.fillStyle = C.acc; g.globalAlpha = 0.85;
    g.lineWidth = 6; g.strokeRect(-150, -62, 300, 124);
    g.lineWidth = 2; g.strokeRect(-138, -50, 276, 100);
    g.font = `700 50px ${F.h}`; g.textAlign = 'center';
    board.stamp.toUpperCase().split(' ').forEach((t, i) => g.fillText(t, 0, -6 + i * 44));
    g.restore(); g.textAlign = 'left'; g.globalAlpha = 1;

    // scheda del sospettato (dai dati del profilo)
    card(g, Board.DOSSIER, '#E9ECE6', (w, h) => {
      const x = -w / 2 + 34;
      let y = -h / 2 + 70;
      g.fillStyle = INK_SOFT; g.font = `500 20px ${F.m}`; g.fillText('SCHEDA N. ' + person.year, x, y);
      g.fillStyle = GREEN; g.fillRect(x, y + 14, 70, 5);
      y += 86;
      g.fillStyle = INK; g.font = `700 58px ${F.h}`;
      g.fillText(person.first.toUpperCase(), x, y); g.fillText(person.last.toUpperCase(), x, y + 56);
      y += 110;
      g.font = `600 24px ${F.b}`; g.fillStyle = '#2f5a3f';
      y = wrap(g, person.role, x, y, w - 68, 32) + 56;
      g.font = `500 22px ${F.m}`; g.fillStyle = INK;
      g.fillText('BASE ....... ' + person.city.toUpperCase(), x, y);
      g.fillText('PISTE ...... ' + Board.CLUES.length + ' PROGETTI', x, y + 36);
    });
    pinShadow(g, Board.DOSSIER.pin);

    // il sospettato: foto in bianco e nero, cartellino col nome, domanda col gesso
    card(g, Board.SUSPECT, '#F1F3EF', (w, h) => {
      const iw = w - 44, ih = h - 130;
      if (photo) { g.filter = 'grayscale(1) contrast(1.12) brightness(.95)'; cover(g, photo, -w / 2 + 22, -h / 2 + 22, iw, ih, 0.5, 0.25); g.filter = 'none'; }
      g.fillStyle = 'rgba(167,232,161,.12)'; g.fillRect(-w / 2 + 22, -h / 2 + 22, iw, ih);
      g.fillStyle = INK; g.font = `400 44px ${F.hand}`; g.textAlign = 'center';
      g.fillText(person.name.toUpperCase(), 0, h / 2 - 42);
      g.textAlign = 'left';
      // domanda col gesso, in alto a sinistra sulla foto
      g.save(); g.translate(-w / 2 + 196, -h / 2 + 112); g.rotate(-0.1);
      g.strokeStyle = 'rgba(242,245,243,.92)'; g.lineWidth = 4;
      g.beginPath(); g.ellipse(0, 0, 168, 60, 0, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(242,245,243,.95)'; g.font = `400 36px ${F.hand}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(board.question, 0, 2);
      g.beginPath(); g.moveTo(70, 52); g.quadraticCurveTo(120, 110, 170, 112); g.stroke();
      g.beginPath(); g.moveTo(150, 96); g.lineTo(172, 112); g.lineTo(148, 124); g.stroke();
      g.restore();
    });
    pinShadow(g, Board.SUSPECT.pin);

    // i progetti
    Board.CLUES.forEach((k, i) => {
      const img = clueImgs[i];
      card(g, k, '#F1F3EF', (w, h) => {
        const iw = w - 32, ih = h - 96;
        if (img) crop(g, img, k.crop, -w / 2 + 16, -h / 2 + 16, iw, ih);
        g.fillStyle = INK; g.font = `400 34px ${F.hand}`; g.textBaseline = 'middle';
        g.fillText(k.label.toUpperCase(), -w / 2 + 70, h / 2 - 40);
        g.fillStyle = GREEN; g.font = `500 22px ${F.m}`;
        g.fillText(pad2(i + 1), -w / 2 + 20, h / 2 - 40);
        g.textBaseline = 'alphabetic';
      });
      pinShadow(g, k.pin);
    });

    // domande sui foglietti
    for (const n of Board.NOTES) {
      card(g, n, '#D9DFC9', (w) => {
        g.fillStyle = INK; g.font = `400 34px ${F.hand}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const words = n.text.split(' ');
        const lines = words.length > 1 && g.measureText(n.text).width > w - 40 ? [words.slice(0, -1).join(' '), words.at(-1)!] : [n.text];
        lines.forEach((t, i) => g.fillText(t, 0, (i - (lines.length - 1) / 2) * 42));
        g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      });
      tape(g, n.cx, n.cy - n.h / 2, 90, n.rot * 2);
    }

    // complici: tre tessere con la sigla (non i loghi dei programmi)
    const T = Board.TOOLS;
    T.names.forEach(([short, name], i) => {
      const x = T.x + i * (T.tile + T.gap) + T.tile / 2, y = T.y + T.tile / 2;
      card(g, { cx: x, cy: y, w: T.tile, h: T.tile, rot: (i - 1) * 0.04 }, '#0E1416', (w) => {
        g.strokeStyle = 'rgba(167,232,161,.55)'; g.lineWidth = 3; g.strokeRect(-w / 2 + 4, -w / 2 + 4, w - 8, w - 8);
        g.fillStyle = C.acc; g.font = `700 50px ${F.h}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(short, 0, 2);
        g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      });
      g.fillStyle = 'rgba(242,245,243,.7)'; g.font = `500 17px ${F.m}`; g.textAlign = 'center';
      g.fillText(name.toUpperCase(), x, T.y + T.tile + 34); g.textAlign = 'left';
    });

    // recapiti
    for (const k of Board.contacts()) {
      card(g, k, '#E9ECE6', (w) => {
        g.textBaseline = 'middle';
        if (k.kind === 'email') {
          g.fillStyle = INK; fit(g, k.label, (s) => `500 ${s}px ${F.m}`, w - 60, 40); g.fillText(k.label, -w / 2 + 30, 4);
        } else {
          g.fillStyle = GREEN; g.fillRect(-w / 2 + 22, -20, 40, 40);
          g.fillStyle = '#E9ECE6'; g.font = `700 26px ${F.h}`; g.textAlign = 'center'; g.fillText(k.kind === 'linkedin' ? 'in' : '*', -w / 2 + 42, 2);
          g.textAlign = 'left'; g.fillStyle = INK; g.font = `600 32px ${F.b}`; g.fillText(k.label, -w / 2 + 80, 4);
        }
        g.textBaseline = 'alphabetic';
      });
      pinShadow(g, k.pin);
    }
    return c;
  })();
  return boardCache.p;
}

/** bacheca per la versione senza 3D: fili e puntine disegnati sopra, già tesi */
export async function boardFlat() {
  const base = await boardTexture();
  const [c, g] = canvas(base.width, base.height);
  g.drawImage(base, 0, 0);
  g.lineCap = 'round';
  for (const s of Board.strings()) {
    const [ax, ay] = s.from, [bx, by] = s.to;
    const sag = Math.hypot(bx - ax, by - ay) * 0.05;
    g.strokeStyle = s.main ? C.acc : '#5E9A59'; g.lineWidth = s.main ? 5 : 3.5;
    g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 6; g.shadowOffsetY = 5;
    g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by); g.stroke();
  }
  g.shadowColor = 'transparent';
  const pins = [Board.SUSPECT.pin, ...Board.contacts().map((k) => k.pin), Board.DOSSIER.pin, ...Board.CLUES.map((k) => k.pin)];
  pins.forEach(([x, y], i) => {
    const r = g.createRadialGradient(x - 4, y - 4, 1, x, y, 12);
    r.addColorStop(0, i < 2 ? '#E4FBE1' : '#E1E7EA'); r.addColorStop(1, i < 2 ? '#5FAE58' : '#69767B');
    g.fillStyle = r; g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill();
  });
  return c;
}
