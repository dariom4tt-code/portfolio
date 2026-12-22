/*
 * Texture disegnate in codice (canvas 2D): niente immagini nuove da scaricare.
 * Copertine DVD della "collana", etichetta della cassetta scritta a mano, fascicolo, quaderno, schermi.
 * Le copertine servono anche all'HTML (scaffale senza 3D).
 */
import { person, projects, videos, notebook, tools, dossier, type Project } from '../data/site';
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

/** disegna un'immagine intera (contain) nel rettangolo, su un fondo del colore del suo bordo */
function contain(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const [t, tg] = canvas(1, 1);
  tg.drawImage(img, 0, 0, Math.max(1, img.width * 0.04), Math.max(1, img.height * 0.04), 0, 0, 1, 1);
  const [r, gg, b] = tg.getImageData(0, 0, 1, 1).data;
  void t;
  g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(x, y, w, h);
  const s = Math.min(w / img.width, h / img.height), dw = img.width * s, dh = img.height * s;
  g.drawImage(img, x + (w - dw) / 2, y + (h - dh) * 0.4, dw, dh);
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
    // copertine col lettering vicino al bordo (PUOK): immagine intera, niente ritaglio
    if (p.coverFit === 'contain') contain(g, img, 0, iy, W, ih);
    else cover(g, img, 0, iy, W, ih, 0.5, 0.45);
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
/* ------------------------------------------------------------------ fascicolo (Chi sono) */

/** pagina del fascicolo in unità logiche: il disegno si scala per la texture 3D e per la vista ingrandita */
export const DPAGE = { w: 600, h: 820 };
const TYPE = '"Courier Prime", "Courier New", ui-monospace, monospace';
const TINK = '#1c1f22', PEN = '#1d2a4a', RED = '#B3262B';

/** graffetta metallica vista dall'alto, centrata in (0, 0) */
function paperclip(g: CanvasRenderingContext2D) {
  g.save(); g.lineCap = 'round';
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 6;
  g.beginPath(); g.roundRect(-18, -54, 40, 108, 20); g.stroke();
  g.strokeStyle = '#A8B2B6'; g.lineWidth = 5;
  g.beginPath(); g.roundRect(-20, -56, 40, 108, 20); g.stroke();
  g.beginPath(); g.roundRect(-11, -40, 22, 78, 11); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(-21, -57, 40, 108, 20); g.stroke();
  g.restore();
}

/** stampa fotografica con bordo bianco e ombra (immagine intera, proporzioni conservate) */
function print(g: CanvasRenderingContext2D, img: HTMLImageElement | null, w: number, h: number, border: number, bottom = border) {
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 14; g.shadowOffsetX = 5; g.shadowOffsetY = 8;
  g.fillStyle = '#F3F1EA'; g.fillRect(-w / 2, -h / 2, w, h);
  g.shadowColor = 'transparent';
  const iw = w - border * 2, ih = h - border - bottom;
  if (img) { g.filter = 'grayscale(1) contrast(1.06)'; cover(g, img, -w / 2 + border, -h / 2 + border, iw, ih, 0.5, 0.32); g.filter = 'none'; }
  else { g.fillStyle = '#2a2f31'; g.fillRect(-w / 2 + border, -h / 2 + border, iw, ih); }
}

/** timbro a inchiostro rosso, un po' consumato */
function stamp(g: CanvasRenderingContext2D, text: string, x: number, y: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.globalAlpha = 0.82; g.strokeStyle = RED; g.fillStyle = RED;
  g.lineWidth = 5; g.strokeRect(-118, -34, 236, 68);
  g.lineWidth = 2; g.strokeRect(-110, -26, 220, 52);
  g.font = `700 38px ${TYPE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 3);
  // inchiostro irregolare: piccoli vuoti
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 160; i++) { g.globalAlpha = Math.random() * 0.5; g.fillRect(-120 + Math.random() * 240, -36 + Math.random() * 72, 2 + Math.random() * 3, 1 + Math.random() * 2); }
  g.restore();
}

/** pagina sinistra: ritratto con graffetta, foto al bar sovrapposta, appunti a penna, timbro */
async function dossierLeft(g: CanvasRenderingContext2D) {
  const [photo, bar] = await Promise.all([loadImage(person.portrait.src), loadImage(dossier.bar.src)]);
  const { w: W, h: H } = DPAGE;
  g.fillStyle = '#B9C4BF'; g.fillRect(0, 0, W, H);
  // ritratto principale (quello della 1.4), fissato con la graffetta
  g.save(); g.translate(250, 318); g.rotate(-0.045);
  print(g, photo, 300, 392, 16, 64);
  g.font = `400 24px ${F.hand}`; g.fillStyle = PEN; g.fillText(person.name, -132, 176);
  g.translate(10, -196); paperclip(g);
  g.restore();
  // foto al bar: in bianco e nero, inclinata, sovrapposta in basso a destra (viso e tazzina visibili)
  const bw = 330, bh = Math.round((bw - 24) * dossier.bar.h / dossier.bar.w) + 24;
  g.save(); g.translate(416, 622); g.rotate(0.075);
  print(g, bar, bw, bh, 12);
  g.restore();
  // appunti a penna
  g.fillStyle = PEN; g.font = `400 30px ${F.hand}`;
  g.save(); g.translate(400, 86); g.rotate(-0.06); g.fillText(dossier.left.caseLabel.replace('CASO N.', 'Caso n.'), 0, 0); g.restore();
  g.save(); g.translate(46, 776); g.rotate(-0.035); g.font = `400 27px ${F.hand}`; g.fillText(dossier.left.note, 0, 0);
  // freccia verso la foto al bar
  g.strokeStyle = PEN; g.lineWidth = 2.5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(300, -14); g.quadraticCurveTo(330, -40, 318, -78); g.stroke();
  g.beginPath(); g.moveTo(308, -66); g.lineTo(318, -80); g.lineTo(326, -66); g.stroke();
  g.restore();
  // timbro: sul cartoncino, lontano dai volti
  stamp(g, dossier.left.stamp, 128, 596, -0.16);
}

/** pagina destra: il dossier dattiloscritto su carta chiara */
function dossierRight(g: CanvasRenderingContext2D) {
  const { w: W, h: H } = DPAGE;
  g.fillStyle = '#B9C4BF'; g.fillRect(0, 0, W, H);
  const sx = 28, sy = 30, sw = W - 56, sh = H - 58;
  g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(sx + 6, sy + 9, sw, sh);
  g.fillStyle = '#F3EFE4'; g.fillRect(sx, sy, sw, sh);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(120,100,70,${Math.random() * 0.05})`; g.fillRect(sx + Math.random() * sw, sy + Math.random() * sh, 2, 2); }
  const x = sx + 30, max = sw - 60;
  // il testo deve stare nel foglio: se non entra, il corpo scende un poco
  for (let fs = 17; fs >= 12; fs -= 0.5) {
    const lh = fs * 1.32;
    const layout = (draw: boolean) => {
      let y = sy + 52;
      g.fillStyle = TINK; g.textBaseline = 'alphabetic';
      g.font = `700 ${fs + 7}px ${TYPE}`; if (draw) g.fillText(dossier.title, x, y);
      y += 12; if (draw) { g.fillStyle = TINK; g.fillRect(x, y, max, 2); g.fillRect(x, y + 5, max, 1); }
      y += 14 + lh;
      for (const [k, v] of dossier.fields) {
        g.font = `400 ${fs - 1}px ${TYPE}`;
        const label = k.toUpperCase();
        const lw = g.measureText(label).width;
        g.font = `700 ${fs}px ${TYPE}`;
        const vw = g.measureText(v).width;
        if (draw) {
          g.font = `400 ${fs - 1}px ${TYPE}`; g.fillStyle = '#4a4640'; g.fillText(label, x, y);
          g.fillStyle = 'rgba(28,31,34,.45)';
          for (let d = x + lw + 8; d < x + max - vw - 8; d += 7) g.fillRect(d, y - 2, 2, 2);
          g.font = `700 ${fs}px ${TYPE}`; g.fillStyle = TINK; g.fillText(v, x + max - vw, y);
        }
        y += lh * 1.12;
      }
      const block = (title: string, body: () => void) => { y += lh * 0.55; g.font = `700 ${fs}px ${TYPE}`; g.fillStyle = TINK; if (draw) g.fillText(title, x, y); y += lh; body(); };
      const para = (t: string) => {
        g.font = `400 ${fs}px ${TYPE}`; g.fillStyle = '#2a2a28';
        let line = '';
        for (const w of t.split(' ')) {
          const tt = line ? line + ' ' + w : w;
          if (g.measureText(tt).width > max && line) { if (draw) g.fillText(line, x, y); y += lh; line = w; } else line = tt;
        }
        if (line) { if (draw) g.fillText(line, x, y); y += lh; }
      };
      block(dossier.marks.title, () => para(dossier.marks.text));
      block(dossier.skills.title, () => {
        g.font = `400 ${fs}px ${TYPE}`; g.fillStyle = '#2a2a28';
        const items = dossier.skills.items, half = Math.ceil(items.length / 2);
        items.forEach((it, i) => { if (draw) g.fillText('— ' + it, x + (i < half ? 0 : max / 2), y + (i % half) * lh); });
        y += half * lh;
      });
      block(dossier.notes.title, () => para(dossier.notes.text));
      block(dossier.quote.title, () => para(dossier.quote.text));
      return y;
    };
    if (layout(false) <= sy + sh - 18 || fs <= 12) { layout(true); break; }
  }
}

/** le due pagine del fascicolo, ciascuna a scala s (unità logiche DPAGE) */
export async function dossierPages(s: number) {
  await loadFonts();
  await Promise.all([document.fonts.load(`400 20px ${TYPE}`), document.fonts.load(`700 20px ${TYPE}`)]).catch(() => undefined);
  const mk = () => { const [c, g] = canvas(Math.round(DPAGE.w * s), Math.round(DPAGE.h * s)); g.scale(s, s); return [c, g] as const; };
  const [l, lg] = mk(), [r, rg] = mk();
  await dossierLeft(lg); dossierRight(rg);
  return { left: l, right: r };
}

/** il fascicolo aperto sulla scrivania: le due pagine affiancate, con la piega al centro */
export async function folderTexture() {
  const s = 1.7;
  const { left, right } = await dossierPages(s);
  const [c, g] = canvas(left.width * 2, left.height);
  g.drawImage(left, 0, 0); g.drawImage(right, left.width, 0);
  const mid = left.width;
  const fold = g.createLinearGradient(mid - 40, 0, mid + 40, 0);
  fold.addColorStop(0, 'rgba(0,0,0,0)'); fold.addColorStop(0.5, 'rgba(0,0,0,.28)'); fold.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fold; g.fillRect(mid - 40, 0, 80, left.height);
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
/**
 * Stato dello schermo, ricavato dalla posizione di scroll (Desk); tutto torna indietro scorrendo all'indietro:
 *  power  0 → 1 accensione con un breve bagliore verde
 *  type   0 → 1 la sequenza al prompt (comando, risposta, domanda, secondo comando), digitata con lo scroll
 *  out    0 → 1 la risposta al secondo comando: CARICAMENTO, poi la barra con la percentuale
 *  bar    0 → 1 la barra: cresce mentre si legge il CV, arriva al 100 % quando il CV ha lasciato l'inquadratura
 *  reveal 0 → 1 a 100 %: "I MIEI COMPLICI DIGITALI" e la prima categoria
 *  tool   categoria (0 → n, con la parte decimale per il cambio pagina)
 *  blink  fase del cursore a blocco (0 o 1)
 */
export interface MonitorState { power: number; type: number; out: number; bar: number; reveal: number; tool: number; blink: number }
export const MONITOR_OFF: MonitorState = { power: 0, type: 0, out: 0, bar: 0, reveal: 0, tool: 0, blink: 0 };

const PROMPT = 'C:\\PORTFOLIO>';
/** la sequenza all'accensione: comandi digitati carattere per carattere, risposte una riga alla volta */
// sequenza esatta (Fase 1.4): due comandi, due righe di risposta, poi CARICAMENTO e la barra
const DOS: { cmd?: string; text?: string; u: number }[] = [
  { cmd: 'dariomatteucci.exe', u: 18 },
  { text: 'dariomatteucci.exe non trovato.', u: 10 },
  { text: 'Chi è Dario Matteucci?', u: 14 },
  { cmd: 'apri complici_digitali', u: 22 },
];
const DOS_U = DOS.reduce((n, l) => n + l.u, 0);
/** barra in modo testo: [████████████░░░░░░░░] 60% (venti caselle) */
const BAR_N = 20;
const PH = '#A9F0A4', PH_DIM = 'rgba(169,240,164,.62)', PH_LOW = 'rgba(169,240,164,.16)';

/**
 * Schermo del monitor in modo testo, come un vecchio terminale a fosfori verdi: carattere monospaziato allineato
 * a sinistra, cursore a blocco, barra a segmenti. Nessun comando reale: è solo un disegno sulla texture.
 * compact (telefono): corpo adattato alla riga più lunga, con il ritorno a capo dopo il prompt.
 */
export class MonitorScreen {
  readonly canvas: HTMLCanvasElement;
  compact = false;
  private g: CanvasRenderingContext2D;
  constructor() { [this.canvas, this.g] = canvas(800, 600); }

  draw(st: MonitorState) {
    const { g } = this, W = 800, H = 600;
    g.shadowBlur = 0; g.globalAlpha = 1;
    if (st.power <= 0) {
      // spento: vetro scuro
      g.fillStyle = '#060908'; g.fillRect(0, 0, W, H);
      this.lines();
      return;
    }
    const bg = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.7);
    bg.addColorStop(0, '#0c1d12'); bg.addColorStop(1, '#030806');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    const on = Math.min(1, st.power * 1.25);
    const term = on * (1 - smooth01(st.reveal));
    if (term > 0) { g.globalAlpha = term; this.terminal(st); }
    if (st.reveal > 0) { g.globalAlpha = smooth01(st.reveal); this.tools(st); }
    // accensione: un breve bagliore verde che si spegne, senza lampo bianco
    if (st.power < 1) {
      g.globalAlpha = 1;
      const k = Math.sin(Math.PI * st.power);
      const glow = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.75);
      glow.addColorStop(0, `rgba(120,230,130,${0.42 * k})`); glow.addColorStop(1, `rgba(40,120,60,${0.12 * k})`);
      g.fillStyle = glow; g.fillRect(0, 0, W, H);
    }
    g.shadowBlur = 0; g.globalAlpha = 1; g.textAlign = 'left';
    this.lines();
  }

  /** testo al prompt e risposta al secondo comando; scorre come un terminale, il comando resta in alto se c'è posto */
  private terminal(st: MonitorState) {
    const { g } = this, W = 800, H = 600, x0 = 64, top = 64, bottom = 52, maxW = W - x0 - 56;
    // corpo: la riga più lunga entra nella larghezza (telefono: a capo dopo il prompt)
    const wrap = this.compact;
    const longest = wrap ? ['dariomatteucci.exe non trovato.', 'apri complici_digitali', `[${'█'.repeat(BAR_N)}] 100%`] : [`${PROMPT} apri complici_digitali`, 'dariomatteucci.exe non trovato.'];
    let fs = wrap ? 46 : 34;
    g.font = `500 ${fs}px ${F.m}`;
    while (fs > 18 && Math.max(...longest.map((t) => g.measureText(t).width)) > maxW) { fs -= 1; g.font = `500 ${fs}px ${F.m}`; }
    const lh = Math.round(fs * 1.38);
    type Row = { h: number; draw: (y: number) => void };
    const rows: Row[] = [];
    const text = (t: string, color = PH, size = fs, weight = 500) => rows.push({
      h: Math.round(size * 1.38), draw: (y) => { g.font = `${weight} ${size}px ${F.m}`; g.fillStyle = color; g.fillText(t, x0, y + size); },
    });
    let cursor: { x: number; row: number } | null = null;
    // sequenza digitata
    let u = st.type * DOS_U;
    for (let i = 0; i < DOS.length && u > 0; i++) {
      const l = DOS[i], k = Math.min(1, u / l.u);
      u -= l.u;
      if (l.cmd !== undefined) {
        const typed = l.cmd.slice(0, Math.round(l.cmd.length * k));
        const second = i === DOS.length - 1;
        if (wrap) {
          text(PROMPT);
          text(typed);
          g.font = `500 ${fs}px ${F.m}`;
          if (k < 1 || (second && st.out <= 0)) cursor = { x: x0 + g.measureText(typed).width + 4, row: rows.length - 1 };
        } else {
          text(`${PROMPT} ${typed}`);
          g.font = `500 ${fs}px ${F.m}`;
          if (k < 1 || (second && st.out <= 0)) cursor = { x: x0 + g.measureText(`${PROMPT} ${typed}`).width + 4, row: rows.length - 1 };
        }
      } else if (k >= 0.5) {
        if (l.text) text(l.text, i === 2 ? PH : PH_DIM); else rows.push({ h: Math.round(lh * 0.6), draw: () => {} });
        cursor = null;
      }
    }
    if (st.type > 0 && st.type < 1 && !cursor) cursor = { x: x0, row: rows.length };
    // risposta al secondo comando: CARICAMENTO, poi la barra a caselle con la percentuale sulla stessa riga
    const steps = st.out * 2;
    if (steps > 0) {
      text('CARICAMENTO');
      if (steps > 1) {
        rows.push({ h: lh, draw: (y) => {
          g.font = `500 ${fs}px ${F.m}`; g.fillStyle = PH;
          const cw = g.measureText('█').width || fs * 0.6;
          const on = Math.floor(Math.min(1, st.bar) * BAR_N + 1e-6);
          let x = x0;
          g.fillText('[', x, y + fs); x += g.measureText('[').width;
          for (let i = 0; i < BAR_N; i++) {
            const cx = x + i * cw, top = y + fs * 0.12, hh = fs * 1.02;
            if (i < on) { g.fillStyle = PH; g.fillRect(cx + 0.5, top, cw - 1, hh); }
            else {
              // casella vuota a puntini, come il carattere ░
              g.fillStyle = PH_LOW;
              for (let yy = 0; yy < 6; yy++) for (let xx = 0; xx < 3; xx++) g.fillRect(cx + 1 + xx * (cw / 3) + (yy % 2) * (cw / 6), top + yy * (hh / 6), Math.max(1, cw / 6), Math.max(1, hh / 12));
            }
          }
          x += BAR_N * cw;
          g.fillStyle = PH;
          g.fillText(`] ${Math.round(Math.min(1, st.bar) * 100)}%`, x, y + fs);
        } });
        cursor = { x: x0, row: rows.length };
      }
    }
    const tops: number[] = [];
    let acc = 0;
    rows.forEach((r) => { tops.push(acc); acc += r.h; });
    const view = H - top - bottom, total = acc + (cursor && cursor.row >= rows.length ? lh : 0);
    // tutta la sequenza resta sullo schermo; scorre solo se non ci sta (telefono, a capo dopo il prompt)
    const off = Math.max(0, total - view);
    g.save();
    g.beginPath(); g.rect(0, top - 8, W, view + 16); g.clip();
    g.shadowColor = PH; g.shadowBlur = 8;
    rows.forEach((r, i) => { const y = top + tops[i] - off; if (y > -r.h && y < H) r.draw(y); });
    // cursore a blocco
    if (cursor && st.blink) {
      const y = top + (cursor.row < rows.length ? tops[cursor.row] : acc) - off;
      g.fillStyle = PH; g.fillRect(cursor.x, y + fs * 0.12, fs * 0.6, fs * 1.02);
    }
    g.restore();
    g.shadowBlur = 0;
  }

  /** a 100 %: i complici digitali, una categoria alla volta, in modo testo */
  private tools(st: MonitorState) {
    const { g } = this, W = 800, H = 600, x0 = 64, n = tools.length;
    const idx = Math.max(0, Math.min(n - 1, Math.floor(st.tool)));
    const local = Math.min(1, Math.max(0, st.tool - idx));
    const group = tools[idx];
    const big = this.compact;
    g.textAlign = 'left'; g.shadowColor = PH; g.shadowBlur = 8;
    g.font = `500 ${big ? 30 : 26}px ${F.m}`; g.fillStyle = PH;
    g.fillText('I MIEI COMPLICI DIGITALI', x0, 76);
    g.textAlign = 'right'; g.fillStyle = PH_DIM;
    g.fillText(`${idx + 1}/${n}`, W - 56, 76);
    g.textAlign = 'left';
    g.fillStyle = PH_LOW; g.fillRect(x0, 96, W - x0 - 56, 3);
    // categoria e strumenti: le righe compaiono in fila al cambio pagina (la prima categoria subito)
    fit(g, `> ${group.group.toUpperCase()}`, (v) => `500 ${v}px ${F.m}`, W - x0 - 56, big ? 52 : 46);
    g.fillStyle = PH; g.shadowBlur = 14;
    g.fillText(`> ${group.group.toUpperCase()}`, x0, 170);
    g.shadowBlur = 8;
    const fs = big ? 40 : 34, lh = Math.round(fs * 1.34), m = group.items.length;
    const show = idx === 0 ? m : Math.min(m, Math.floor(local * m * 14) + 1);
    g.font = `400 ${fs}px ${F.m}`;
    group.items.slice(0, show).forEach((name, i) => {
      g.fillStyle = PH; g.fillText(`  ■ ${name}`, x0, 236 + i * lh);
    });
    // cursore a blocco sotto l'elenco
    if (st.blink) { g.fillStyle = PH; g.fillRect(x0, 236 + show * lh - fs * 0.88, fs * 0.6, fs * 1.02); }
    g.shadowBlur = 0;
    // indicatore delle categorie, a segmenti
    for (let i = 0; i < n; i++) { g.fillStyle = i === idx ? PH : PH_LOW; g.fillRect(x0 + i * 40, H - 62, 30, 12); }
    // cambio categoria: una banda luminosa scende sullo schermo
    if (local < 0.06 && idx > 0) {
      const y = (local / 0.06) * H;
      const band = g.createLinearGradient(0, y - 60, 0, y);
      band.addColorStop(0, 'rgba(169,240,164,0)'); band.addColorStop(1, 'rgba(169,240,164,.3)');
      g.fillStyle = band; g.fillRect(0, y - 60, W, 60);
    }
  }

  private lines() {
    const { g } = this;
    for (let y = 0; y < 600; y += 4) { g.fillStyle = 'rgba(0,0,0,.26)'; g.fillRect(0, y, 800, 2); }
  }
}

const smooth01 = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };

/* ------------------------------------------------------------------ superfici */

/* ------------------------------------------------------------------ legno scuro della scrivania */

/** generatore pseudo-casuale con seme: la venatura è la stessa a ogni visita */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** rumore a griglia (gw × gh celle, interpolazione morbida) in u, v ∈ [0, 1] */
function gridNoise(rnd: () => number, gw: number, gh: number) {
  const v = new Float32Array((gw + 1) * (gh + 1)).map(() => rnd() * 2 - 1);
  return (u: number, w: number) => {
    const x = u * gw, y = w * gh, i = Math.min(gw - 1, x | 0), j = Math.min(gh - 1, y | 0);
    let fx = x - i, fy = y - j;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const k = j * (gw + 1) + i, a = v[k], b = v[k + 1], c = v[k + gw + 1], d = v[k + gw + 2];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

/**
 * Piano in legno scuro, tre tavole lungo la larghezza: venatura naturale (anelli deformati, fibre, nodi appena
 * accennati), leggere differenze tra le tavole, graffi e una zona appena lucidata dall'uso, quasi impercettibili.
 * Tre mappe dallo stesso disegno: colore (sRGB), rilievo (venatura e giunte appena incise), ruvidità (canale verde).
 */
export async function woodMaps(W: number, H: number, budget = 10) {
  const rnd = seeded(1987);
  const [color, gc] = canvas(W, H), [bump, gb] = canvas(W, H), [rough, gr] = canvas(W, H);
  const C0 = [33, 27, 24], C1 = [16, 13, 12], C2 = [47, 39, 34];
  const warpA = gridNoise(rnd, 6, 5), warpB = gridNoise(rnd, 24, 14), ringN = gridNoise(rnd, 10, 8), ringW = gridNoise(rnd, 40, 40);
  const toneN = gridNoise(rnd, 5, 4), fiberN = gridNoise(rnd, 70, 6), knotN = gridNoise(rnd, 3, 3);
  const boards = 3, bh = H / boards;
  const bTone = Array.from({ length: boards }, () => (rnd() - 0.5) * 0.14);
  const bOff = Array.from({ length: boards }, () => rnd() * 500);
  const rows = new Float32Array(H * 4).map(() => rnd());
  const cd = gc.createImageData(W, H), bd = gb.createImageData(W, H), rd = gr.createImageData(W, H);
  const ring = H / 70;
  // a fette di pochi millisecondi: la pagina resta reattiva mentre il legno si disegna
  let t0 = performance.now();
  for (let y = 0; y < H; y++) {
    if (performance.now() - t0 > budget) { await new Promise((r) => setTimeout(r, 0)); t0 = performance.now(); }
    const b = Math.min(boards - 1, (y / bh) | 0), yb = y - b * bh, vv = y / H;
    const seam = Math.min(yb, bh - yb);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      // anelli: righe quasi parallele alla lunghezza, piegate dal rumore; un nodo morbido ogni tanto
      const knot = Math.max(0, knotN(u, vv) - 0.55) * 4;
      const w = warpA(u, vv) * H * 0.05 + warpB(u, vv) * H * 0.008 + knot * H * 0.011;
      const v = (yb + w + bOff[b]) / (ring * (1 + 0.35 * ringN(u, vv)));
      const f = v - Math.floor(v);
      // anello tardivo: più o meno marcato lungo la tavola, così le righe non sembrano curve di livello
      const late = f > 0.7 ? Math.sin(((f - 0.7) / 0.3) * Math.PI) * (0.55 + 0.45 * ringW(u * 3 % 1, (Math.floor(v) * 0.137) % 1)) : 0;
      // fibre: righe sottili che seguono la venatura, più marcate a tratti
      const fr = rows[((y + w * 0.6) | 0) & (H * 4 - 1)] ?? 0.5;
      const fiber = (fr - 0.5) * (0.6 + 0.4 * fiberN(u, vv));
      const tone = 1 + bTone[b] + toneN(u, vv) * 0.1;
      const dark = 0.42 * late + 0.3 * fiber;
      const i = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) {
        const base = C0[c] + (dark < 0 ? (C2[c] - C0[c]) * -dark * 1.6 : (C1[c] - C0[c]) * dark);
        cd.data[i + c] = base * tone * (seam < 1.5 ? 0.55 : 1);
      }
      cd.data[i + 3] = 255;
      const h = 150 - 30 * late - 16 * fiber - (seam < 2 ? 90 : 0);
      bd.data[i] = bd.data[i + 1] = bd.data[i + 2] = h; bd.data[i + 3] = 255;
      // ruvidità: i pori della venatura un poco più opachi
      const r = 165 + 30 * late + 10 * fiber;
      rd.data[i] = 0; rd.data[i + 1] = r; rd.data[i + 2] = 0; rd.data[i + 3] = 255;
    }
  }
  gc.putImageData(cd, 0, 0); gb.putImageData(bd, 0, 0); gr.putImageData(rd, 0, 0);
  // usura: davanti al centro, dove si appoggiano le braccia, il legno è appena più lucido
  const wear = (g: CanvasRenderingContext2D, col: string) => {
    const gr2 = g.createRadialGradient(W * 0.5, H * 0.82, 10, W * 0.5, H * 0.82, W * 0.32);
    gr2.addColorStop(0, col); gr2.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr2; g.fillRect(0, 0, W, H);
  };
  wear(gc, 'rgba(90,72,58,.07)');
  gr.globalCompositeOperation = 'multiply'; wear(gr, 'rgba(255,200,255,.6)'); gr.globalCompositeOperation = 'source-over';
  // graffi sottili, quasi invisibili
  for (let n = 0; n < 34; n++) {
    const x = rnd() * W, y = rnd() * H, a = (rnd() - 0.5) * 0.7, l = 20 + rnd() * W * 0.06;
    const line = (g: CanvasRenderingContext2D, col: string, lw: number) => {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    };
    line(gc, `rgba(120,100,84,${0.05 + rnd() * 0.06})`, 0.8);
    line(gb, 'rgba(0,0,0,.35)', 1);
  }
  return { color, bump, rough };
}

/** tela 1 × 1 di un colore: segnaposto delle mappe finché il legno non è pronto */
export function solid(color: string) {
  const [c, g] = canvas(1, 1);
  g.fillStyle = color; g.fillRect(0, 0, 1, 1);
  return c;
}

/** ombra di contatto di una custodia: rettangolo morbido (alfa), più scuro sotto il centro */
export function contactShadow() {
  const W = 148, H = 192;
  const [c, g] = canvas(W, H);
  // l'ombra sfocata di un rettangolo disegnato fuori dalla tela: resta solo la sfumatura
  g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 16; g.shadowOffsetX = W * 2;
  g.fillStyle = '#000';
  const mx = W * (2.5 / 18.5), my = H * (2.5 / 24);
  g.fillRect(mx - W * 2, my, W - mx * 2, H - my * 2);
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
  /** fotogramma del video già composto (16:9 nel 4:3) con il bagliore dei fosfori: calcolato una volta sola */
  private poster: HTMLCanvasElement | null = null;
  constructor() {
    [this.canvas, this.g] = canvas(512, 384);
    const [n] = canvas(128, 96);
    this.noise = n;
    void loadImage(videos[0].poster.src).then((i) => {
      if (!i) return;
      const [pc, pg] = canvas(512, 384);
      cover(pg, i, 0, 384 * 0.125, 512, 384 * 0.75);
      pg.globalCompositeOperation = 'lighter'; pg.globalAlpha = 0.14; pg.filter = 'blur(5px)';
      pg.drawImage(pc, 0, 0);
      pg.filter = 'none'; pg.globalAlpha = 1; pg.globalCompositeOperation = 'source-over';
      this.poster = pc;
    });
    void loadFonts();
  }
  /**
   * on: 0 spento → 1 acceso; static: intensità del disturbo; playing: player sopra, schermo scuro; card: segnale interrotto;
   * plain: solo accensione e disturbo, senza il fotogramma del video né le scritte (Darioflix: il resto è sul vetro in HTML)
   */
  draw(on: number, stat: number, playing: boolean, t: number, card = false, plain = false) {
    const { g } = this, W = 512, H = 384;
    g.fillStyle = '#050708'; g.fillRect(0, 0, W, H);
    if (playing) return;
    if (on > 0) {
      // l'immagine si apre da una riga orizzontale
      const open = Math.min(1, on * 1.4);
      const h = Math.max(2, H * open);
      g.save(); g.beginPath(); g.rect(0, (H - h) / 2, W, h); g.clip();
      if (card) this.card(t);
      else if (this.poster && on > 0.5 && !plain) {
        g.globalAlpha = Math.min(1, (on - 0.5) * 3);
        // 16:9 a larghezza piena, centrato nel 4:3: il 12,5 % sopra e sotto resta nero
        g.drawImage(this.poster, 0, 0);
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
      if (stat > 0.15) {
        // banda di tracking del VHS: una fascia chiara e sfrangiata che scorre in verticale
        const by = ((t * 0.9) % 1) * (H + 60) - 30;
        g.globalAlpha = Math.min(1, stat) * 0.5; g.fillStyle = 'rgba(235,240,236,.55)';
        for (let k = 0; k < 14; k++) g.fillRect(Math.random() * W * 0.3, by + k * 2, W * (0.5 + Math.random() * 0.5), 1.5);
        g.globalAlpha = 1;
      }
      // scanline appena accennate, bordi più scuri (il bagliore dei fosfori è già nel fotogramma)
      g.fillStyle = 'rgba(0,0,0,.11)';
      for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
      const vg = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.66);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      if (on > 0.9 && !card && stat < 0.9 && !plain) {
        g.font = `500 18px ${F.m}`; g.fillStyle = C.acc; g.shadowColor = C.acc; g.shadowBlur = 6;
        g.fillText('CH 03 · VHS', 22, 36);
        if (Math.floor(t * 1.4) % 2 === 0) g.fillText('▶ PLAY', W - 110, 36);
        g.shadowBlur = 0;
      }
      g.restore();
      if (open < 1) { g.fillStyle = 'rgba(230,255,235,.9)'; g.fillRect(0, H / 2 - 1, W, 2); }
    }
  }
  /** cartello d'interruzione, come quelli della TV di una volta: bianco su nero, un po' sfocato, che trema appena */
  private card(t: number) {
    const { g } = this, W = 512, H = 384;
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, W, H);
    const jx = Math.sin(t * 31) * 0.6, jy = Math.random() < 0.06 ? 2 : 0;
    g.save();
    g.font = `600 31px ${F.b}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(238,238,232,.94)'; g.shadowColor = 'rgba(255,255,255,.75)'; g.shadowBlur = 9;
    g.filter = 'blur(.6px)';
    ['LA TRASMISSIONE', 'SARÀ RIPRESA', 'IL PIÙ PRESTO POSSIBILE'].forEach((line, i) => g.fillText(line, W / 2 + jx, H / 2 - 50 + i * 50 + jy));
    g.restore();
  }
}

/**
 * Riflesso del vetro bombato (si somma allo schermo): la stanza in penombra, una finestra di luce morbida in alto a
 * sinistra e un filo di luce lungo il bordo superiore. Appena percettibile: non disturba la lettura.
 */
export function crtReflection() {
  const W = 512, H = 384;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const r = g.createRadialGradient(W * 0.22, H * 0.18, 4, W * 0.22, H * 0.18, W * 0.46);
  r.addColorStop(0, 'rgba(205,222,232,.16)'); r.addColorStop(0.5, 'rgba(205,222,232,.05)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, W, H);
  const d = g.createLinearGradient(0, 0, W, H);
  d.addColorStop(0.18, 'rgba(0,0,0,0)'); d.addColorStop(0.24, 'rgba(220,232,240,.07)'); d.addColorStop(0.3, 'rgba(0,0,0,0)');
  g.fillStyle = d; g.fillRect(0, 0, W, H);
  const top = g.createLinearGradient(0, 0, 0, 22);
  top.addColorStop(0, 'rgba(230,238,242,.14)'); top.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = top; g.fillRect(W * 0.08, 0, W * 0.84, 22);
  return c;
}

/** lamiera forata dell'altoparlante: fori in file sfalsate su plastica scura (serve anche da rilievo) */
export function speakerGrille() {
  const W = 124, H = 210;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#2a3134'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#030405';
  for (let row = 0, y = 8; y < H - 4; row++, y += 8.6) {
    for (let x = 8 + (row % 2) * 5; x < W - 4; x += 10) { g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill(); }
  }
  return c;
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

/** La bacheca: l'illustrazione di Dario così com'è, nella versione per la texture 3D. */
export function boardTexture() {
  boardCache.p ??= (async () => {
    const { w: W, h: H, src } = Board.TEX;
    const [c, g] = canvas(W, H);
    const base = await loadImage(src);
    g.fillStyle = '#1a1512'; g.fillRect(0, 0, W, H);
    if (base) { g.imageSmoothingQuality = 'high'; g.drawImage(base, 0, 0, W, H); }
    return c;
  })();
  return boardCache.p;
}
