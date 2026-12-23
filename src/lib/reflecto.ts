/*
 * Reflecto: trailer 04 di Darioflix (pacchetto Reflecto v3, reflecto.mjs), disegnato su canvas 2D 1672 × 941
 * (16:9). drawReflecto riceve solo il progresso lineare 0–1 della scheda, calcolato dalla scena (nessun ascoltatore
 * di scroll, nessun tempo) e gestisce da sola sei intervalli uguali: logo centrato con lieve zoom, look iniziale,
 * sport, ufficio, sera, dissolvenza su nero e locandina completa con logo e specchio. Camera fissa, tagli diretti
 * tra le pose; con movimento ridotto niente zoom né dissolvenze. Immagini intere (le pose cambiano anche fuori dallo
 * specchio). Il disegno è quello del pacchetto, invariato, con i tipi. Restituisce l'indice della scena (0–5).
 */
export interface ReflectoAssets { copertina: CanvasImageSource; base: CanvasImageSource; sport: CanvasImageSource; ufficio: CanvasImageSource; sera: CanvasImageSource }
type LookKey = 'base' | 'sport' | 'ufficio' | 'sera';

export function drawReflecto(c: CanvasRenderingContext2D, a: ReflectoAssets, p: number, reduced = false) {
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  const fade = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };
  const t = 6 * clamp(Number.isFinite(p) ? p : 0), i = Math.min(5, Math.floor(t));
  const W = 1672, H = 941;
  c.save();
  c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0);
  c.globalAlpha = 1;
  c.fillStyle = '#020307';
  c.fillRect(0, 0, W, H);
  if (i === 0) {
    const z = reduced ? 1 : 0.94 + 0.06 * fade(t / 0.83);
    c.globalAlpha = reduced ? 1 : 1 - fade((t - 0.84) / 0.16);
    c.drawImage(a.copertina, 65, 398, 922, 280, (W - 922 * z) / 2, (H - 280 * z) / 2, 922 * z, 280 * z);
  } else if (i === 5) {
    c.globalAlpha = reduced ? 1 : fade((t - 5) / 0.32);
    c.drawImage(a.copertina, 0, 0, W, H);
  } else {
    const key = (['', 'base', 'sport', 'ufficio', 'sera'] as const)[i] as LookKey;
    if (!reduced && i === 1) c.globalAlpha = fade((t - 1) / 0.14);
    if (!reduced && i === 4) c.globalAlpha = 1 - fade((t - 4.77) / 0.23);
    c.drawImage(a[key], 0, 0, W, H);
  }
  c.restore();
  return i;
}

/** le sei scene, nell'ordine (nomi della demo); la versione semplice usa le prime cinque come comandi */
export const REFLECTO_SCENES = ['Reflecto', 'Allo specchio', 'Sport', 'Ufficio', 'Sera', 'Reflecto'];
export const REFLECTO_LABEL = 'Reflecto: la stessa persona allo specchio, poi tre abbinamenti (sport, ufficio, sera)';

/* cinque WebP scaricati e decodificati una volta; se uno manca la promessa dà null e resta la copertina */
const BASE = '/img/darioflix/reflecto/v3/';
let loading: Promise<ReflectoAssets | null> | null = null;
export function loadReflecto(): Promise<ReflectoAssets | null> {
  if (loading) return loading;
  const keys = ['copertina', 'base', 'sport', 'ufficio', 'sera'] as const;
  loading = Promise.all(keys.map((k) => {
    const im = new Image();
    im.decoding = 'async';
    im.src = `${BASE}${k}.webp`;
    return im.decode().then(() => im);
  }))
    .then((ims) => Object.fromEntries(keys.map((k, i) => [k, ims[i]])) as unknown as ReflectoAssets)
    .catch(() => { loading = null; return null; });
  return loading;
}
