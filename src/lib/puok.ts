/*
 * PUOK oltre Napoli: trailer 03 di Darioflix, disegnato su canvas 2D 1280 × 720 (pacchetto Darioflix v3, puok.js).
 * drawPuok riceve solo il progresso lineare 0–1 del progetto, calcolato dalla scena: nessun ascoltatore di scroll,
 * nessun tempo. Montaggio v2: copertina, viaggio Napoli → Madrid (Campania e regione di Madrid arancioni), food
 * truck con sei settimane numerate, 4 panini pensati per Madrid + 4 classici di Napoli, "Nápoles se encuentra con
 * España". Proposta didattica. Mappa semplificata da Natural Earth (pubblico dominio); font Oswald (SIL OFL,
 * public/fonts/puok/OFL.txt). Il disegno è quello del pacchetto, invariato, con i tipi.
 */
export type PuokImg = CanvasImageSource;
export interface PuokAssets {
  /** anelli della mappa: [regione evidenziata, punti in px del fotogramma 1280 × 720] */
  map: [boolean, [number, number][]][];
  cover: PuokImg; mark: PuokImg; tortilla: PuokImg; chorizo: PuokImg; jamon: PuokImg; calamares: PuokImg;
}
type FoodKey = 'tortilla' | 'chorizo' | 'jamon' | 'calamares';

export function drawPuok(c: CanvasRenderingContext2D, a: PuokAssets, p: number) {
  p = Math.max(0, Math.min(1, p));
  const blue = '#0b369c', cream = '#fff0d4', orange = '#ff7100';
  const box = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const word = (s: string, x: number, y: number, sz: number, col: string, align: CanvasTextAlign = 'left', max = 1250) => {
    c.textAlign = align; c.fillStyle = col; c.font = 'bold ' + sz + 'px PuokFont, sans-serif'; c.fillText(s, x, y, max);
  };
  const dot = (x: number, y: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const phase = (l: number, r: number) => Math.max(0, Math.min(1, (p - l) / (r - l)));
  c.save(); c.scale(c.canvas.width / 1280, c.canvas.height / 720); box(0, 0, 1280, 720, orange);
  if (p < 0.095) c.drawImage(a.cover, 0, 0, 1280, 720);
  else if (p < 0.33) {
    box(0, 0, 1280, 720, blue);
    for (const [es, ring] of a.map) {
      c.beginPath(); for (const [x, y] of ring) c.lineTo(x, y); c.closePath();
      c.fillStyle = es ? orange : cream; c.fill(); c.strokeStyle = es ? orange : blue; c.lineWidth = es ? 1.5 : 1.2; c.stroke();
    }
    const t = phase(0.12, 0.295), xy = (k: number): [number, number] => [1028 - 756 * k, 353 + 25 * k - 602 * k * (1 - k)];
    for (const full of [true, false]) {
      c.beginPath(); for (let i = 0; i <= 100; i++) c.lineTo(...xy((i * (full ? 1 : t)) / 100));
      c.strokeStyle = full ? '#071943' : orange; c.lineWidth = full ? 6 : 9; c.setLineDash(full ? [11, 11] : []); c.stroke();
    }
    c.setLineDash([]);
    for (const [x, y, s] of [[1028, 353, 'NAPOLI'], [272, 378, 'MADRID']] as [number, number, string][]) {
      dot(x, y, 9, cream); dot(x, y, 5, blue); box(x - 99, y + 57, 198, 74, '#061e60'); word(s, x, y + 115, 46, cream, 'center');
    }
    let [x, y] = xy(t); y -= 82;
    c.beginPath(); c.moveTo(x, y + 47); c.lineTo(x - 14, y + 60); c.lineTo(x, y + 78); c.lineTo(x + 14, y + 60); c.fillStyle = blue; c.fill();
    dot(x, y, 64, blue); dot(x, y, 57, orange);
    c.save(); c.beginPath(); c.arc(x, y, 55, 0, Math.PI * 2); c.clip(); c.drawImage(a.mark, x - 43, y - 49, 86, 99); c.restore();
    box(0, 0, 530, 115, blue); word('PUOK ON THE ROAD', 40, 83, 56, cream);
  } else if (p < 0.53) {
    c.drawImage(a.cover, 730, 0, 1190, 1080, 487, 0, 793, 720);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(580, 0); c.lineTo(462, 720); c.lineTo(0, 720); c.fillStyle = blue; c.fill();
    word('TEST A MADRID', 52, 91, 46, cream); word('6', 42, 409, 340, orange); word('SETTIMANE', 50, 513, 81, cream, 'left', 410); word('IN FOOD TRUCK', 54, 586, 53, orange, 'left', 398);
    for (let i = 0; i < 6; i++) {
      const on = i < 1 + Math.floor(phase(0.33, 0.464) * 5), left = 54 + i * 66;
      box(left, 616, 56, 62, cream); box(left + 3, 619, 50, 56, on ? orange : blue); word(String(i + 1), left + 28, 663, 39, on ? '#061e60' : cream, 'center');
    }
  } else if (p < 0.848) {
    word('IL MENÙ DEL TEST', 42, 100, 83, blue, 'left', 765); word('4 + 4', 1236, 97, 78, cream, 'right');
    box(44, 131, 1192, 4, blue);
    (['tortilla', 'chorizo', 'jamon', 'calamares'] as FoodKey[]).forEach((key, i) => {
      const x = 40 + 304 * i, k = phase(0.53 + i * 0.055, 0.567 + i * 0.055);
      if (!k) word('0' + (i + 1), x + 143, 387, 90, cream, 'center');
      if (k > 0) {
        c.save(); c.beginPath(); c.rect(x, 160, 287, 290); c.clip();
        c.drawImage(a[key], 0, 0, 600, [588, 560, 598, 606][i], x, 160 + 282 * (1 - k) ** 3, 287, [281, 268, 286, 290][i]);
        c.restore();
      }
    });
    word('4 PANINI PENSATI PER MADRID', 48, 552, 61, blue, 'left', 720); word('+ 4 CLASSICI DI NAPOLI', 48, 630, 56, cream);
  } else {
    word('NÁPOLES', 44, 221, 177, blue);
    word('SE ENCUENTRA', 48, 371, 143, cream, 'left', 1175);
    word('CON ESPAÑA.', 45, 535, 157, blue, 'left', 890);
    box(54, 584, 611, 5, blue); word('PUOK  /  MADRID', 53, 659, 52, blue);
  }
  c.restore();
}

/*
 * Ritmo del trailer lungo lo scroll: il disegno (approvato) resta identico, cambia solo quanta parte della scheda
 * occupa ogni sequenza. q è il progresso della scheda, il risultato il progresso del montaggio v2 da passare a
 * drawPuok. Tratti lineari, nessun tempo:
 *   0–10 %  copertina                          (montaggio 0–0,095)
 *  10–35 %  viaggio da Napoli a Madrid          (0,095–0,33)
 *  35–55 %  food truck e sei settimane di test  (0,33–0,53)
 *  55–73 %  i quattro panini, uno dopo l'altro  (0,53–0,732)
 *  73–85 %  i quattro panini interi, fermi      (0,732–0,848): l'ultimo resta il tempo di guardarlo
 *  85–100 % Nápoles se encuentra con España     (0,848–1)
 */
const PACE: [number, number][] = [[0, 0], [0.1, 0.095], [0.35, 0.33], [0.55, 0.53], [0.73, 0.732], [0.85, 0.848], [1, 1]];
export function puokPace(q: number) {
  const x = Math.max(0, Math.min(1, Number.isFinite(q) ? q : 0));
  for (let i = 1; i < PACE.length; i++) {
    const [q0, p0] = PACE[i - 1], [q1, p1] = PACE[i];
    if (x <= q1) return p0 + ((x - q0) / (q1 - q0)) * (p1 - p0);
  }
  return 1;
}

/*
 * Materiali: mappa, sei immagini WebP decodificate e il font (PuokFont, peso 700). Si caricano una volta, avvicinandosi
 * alla sezione; se qualcosa manca la promessa dà null e nella TV resta la copertina.
 */
const BASE = '/img/darioflix/puok/';
const FONT = '/fonts/puok/Oswald_700Bold.ttf';
let loading: Promise<PuokAssets | null> | null = null;
export function loadPuok(): Promise<PuokAssets | null> {
  if (loading) return loading;
  const img = (name: string) => {
    const im = new Image();
    im.decoding = 'async';
    im.src = `${BASE}${name}.webp`;
    return im.decode().then(() => im);
  };
  const font = async () => {
    if (!document.fonts) return;
    if (![...document.fonts].some((f) => f.family === 'PuokFont')) {
      const ff = new FontFace('PuokFont', `url(${FONT})`, { weight: '700' });
      document.fonts.add(ff);
    }
    await document.fonts.load('bold 56px PuokFont');
  };
  const keys = ['cover', 'mark', 'tortilla', 'chorizo', 'jamon', 'calamares'] as const;
  loading = Promise.all([fetch(`${BASE}map.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))), ...keys.map(img), font()])
    .then(([map, ...ims]) => {
      const a = { map } as PuokAssets;
      keys.forEach((k, i) => { a[k] = ims[i] as HTMLImageElement; });
      return a;
    })
    .catch(() => { loading = null; return null; });
  return loading;
}
