/*
 * Regia delle scene. Sul desktop il sito è un'unica scena fissa (stage): lo scroll nativo scorre una "pellicola" (reel)
 * e ogni tratto della pellicola corrisponde a una scena o a una transizione.
 * Lunghezze in altezze di schermo. Le posizioni in px si ricalcolano a ogni resize (refreshInit).
 *
 * Sul telefono (in verticale o comunque ≤ 820 px, senza movimento ridotto) le scene sono in flusso. La stanza 3D
 * riempie lo schermo dietro alla pagina; ogni scena comincia con una finestra libera (l'oggetto, in alto) e
 * prosegue con un pannello di lettura sullo stesso sfondo, scurito da un gradiente. I tratti della pellicola si
 * misurano dalla pagina: una scena comincia quando la sua finestra arriva sotto l'intestazione.
 */
/** tIn: lunghezza della transizione che porta a questa scena (se diversa da T); f: tratto minimo in flusso */
export interface SceneDef { id: string; label: string; body: { d: number; m: number; f: number }; tIn?: number }

export const SCENES: SceneDef[] = [
  { id: 'top', label: 'Apertura', body: { d: 2.5, m: 2.2, f: 2.2 } },
  { id: 'profilo', label: 'Chi sono', body: { d: 0.9, m: 1.6, f: 0.1 }, tIn: 1.6 },
  { id: 'quaderno', label: 'Quaderno', body: { d: 1.8, m: 1.8, f: 0.3 } },
  { id: 'video', label: 'Video', body: { d: 2.1, m: 2.0, f: 0.15 } },
  { id: 'progetti', label: 'Progetti', body: { d: 0.9, m: 0.9, f: 0.1 } },
  { id: 'cv', label: 'Curriculum', body: { d: 2.2, m: 2.6, f: 0.2 } },
  { id: 'contatti', label: 'Contatti', body: { d: 1.3, m: 1.2, f: 0.1 } },
];

/** lunghezza di una transizione tra due scene */
export const T = 0.9;

/** telefono: scene in flusso con la fascia visiva in alto */
export const FLOW_MQ = '(max-width: 820px) and (prefers-reduced-motion: no-preference)';
export const isFlow = () => typeof window !== 'undefined' && matchMedia(FLOW_MQ).matches;
/** altezza dell'intestazione (--head) e spazio tra la finestra dell'oggetto e il pannello di lettura */
export const HEAD = 64;
export const GAP = 16;

/** testo ingrandito dal sistema (rem oltre 16 px): la finestra dell'oggetto si riduce */
const textScale = () => (typeof document === 'undefined' ? 1 : parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1);

/**
 * Fascia dell'oggetto di una scena in flusso: px dall'alto dello schermo (intestazione compresa).
 * Circa il 40–48 % dell'altezza utile sotto l'intestazione; meno sui telefoni bassi e con il testo ingrandito.
 */
export function bandPx(id: string, vw: number, vh: number) {
  if (id === 'top') return vh;
  if (vw > vh) return Math.round(vh * 0.58);
  const k = (vh < 700 ? 0.88 : 1) * (textScale() > 1.15 ? 0.85 : 1);
  const useful = vh - HEAD;
  if (id === 'contatti') return HEAD + Math.round(Math.min(useful * 0.46 * k, vw * 0.74));
  const f: Record<string, number> = { profilo: 0.44, quaderno: 0.48, video: 0.44, progetti: 0.44, cv: 0.44 };
  return HEAD + Math.round(useful * (f[id] ?? 0.44) * k);
}

export interface Seg { id: string; index: number; label: string; start: number; end: number }

export const stage = {
  vh: typeof window !== 'undefined' ? window.innerHeight : 800,
  segs: [] as Seg[],
  total: 0,
  byId: {} as Record<string, Seg>,
  flow: false,
  /** fascia visiva di ogni scena (solo in flusso) */
  band: [] as number[],
};

function finish(vh: number) {
  stage.vh = vh;
  stage.total = stage.segs[stage.segs.length - 1].end;
  stage.byId = Object.fromEntries(stage.segs.map((s) => [s.id, s]));
  return stage;
}

/** in flusso: imposta le altezze minime e misura dove cominciano e finiscono le scene */
function computeFlow(vw: number, vh: number): boolean {
  const els = SCENES.map((s) => document.getElementById(s.id));
  if (els.some((e) => !e)) return false;
  const root = document.documentElement;
  const flat = root.classList.contains('flat');
  const R = SCENES.map((s) => (flat && s.id !== 'top' ? HEAD : bandPx(s.id, vw, vh)));
  // la prima scena resta ferma (sticky) per l'apertura e il volo nel muro; poi arriva la finestra di "Chi sono"
  const h0 = Math.round((SCENES[0].body.f + (SCENES[1].tIn ?? T)) * vh + HEAD);
  els[0]!.style.setProperty('--h0', `${h0}px`);
  // finestra dell'oggetto: dall'intestazione al pannello di lettura
  SCENES.forEach((_s, i) => { if (i) els[i]!.style.setProperty('--win', `${R[i] - HEAD + GAP}px`); });
  stage.segs = SCENES.map((s, i) => {
    if (i === 0) return { id: s.id, index: 0, label: s.label, start: 0, end: Math.round(s.body.f * vh) };
    const top = els[i]!.getBoundingClientRect().top + scrollY;
    const c = els[i]!.querySelector('.scene__content')!.getBoundingClientRect();
    const start = Math.round(top - HEAD);
    const end = Math.max(start + Math.round(s.body.f * vh), Math.round(c.bottom + scrollY - vh));
    return { id: s.id, index: i, label: s.label, start, end };
  });
  stage.band = R;
  return true;
}

export function computeLayout() {
  const vh = window.innerHeight, vw = window.innerWidth;
  stage.flow = isFlow();
  if (stage.flow && computeFlow(vw, vh)) return finish(vh);
  stage.flow = false;
  const mobile = vw <= 820;
  let pos = 0;
  stage.segs = SCENES.map((s, i) => {
    if (i > 0) pos += (s.tIn ?? T) * vh;
    const start = Math.round(pos);
    pos += (mobile ? s.body.m : s.body.d) * vh;
    return { id: s.id, index: i, label: s.label, start, end: Math.round(pos) };
  });
  return finish(vh);
}

computeLayout();

export const seg = (id: string) => stage.byId[id];
/** scena attiva per una posizione di scroll: il cambio avviene a metà transizione, quando il retino copre tutto */
export function sceneAt(y: number): number {
  const s = stage.segs;
  for (let i = 0; i < s.length - 1; i++) if (y < (s[i].end + s[i + 1].start) / 2) return i;
  return s.length - 1;
}
