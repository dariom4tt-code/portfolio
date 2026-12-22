/*
 * Regia delle scene. Sul desktop il sito è un'unica scena fissa (stage): lo scroll nativo scorre una "pellicola" (reel)
 * e ogni tratto della pellicola corrisponde a una scena o a una transizione.
 * Lunghezze in altezze di schermo. Le posizioni in px si ricalcolano a ogni resize (refreshInit).
 *
 * Sul telefono (in verticale o comunque ≤ 820 px, senza movimento ridotto) le scene sono in flusso. La stanza 3D
 * riempie lo schermo dietro alla pagina; ogni scena comincia con una finestra libera e prosegue con un pannello di
 * lettura sullo stesso sfondo, scurito da un gradiente. L'oggetto sta nella fascia in alto (sotto l'intestazione).
 * I tratti si misurano dalla pagina:
 *  - una scena comincia quando il suo pannello arriva sotto la fascia (bordo E = fascia + GAP);
 *  - nelle scene di lettura (Chi sono, CV) il testo attraversa la fascia e la scena finisce quando l'ultima riga,
 *    con la sfumatura, è uscita sotto l'intestazione;
 *  - nelle scene in cui l'oggetto racconta il lavoro (PROTECT) il pannello è ritagliato al bordo E: il testo scorre
 *    sotto l'oggetto senza coprirlo, e la scena finisce quando l'ultima riga è sparita al bordo;
 *  - solo dopo la camera va all'oggetto successivo (MOVE), mentre sale la finestra della scena seguente.
 */
import { tools, projectOrder } from '../data/site';

/** tIn: lunghezza della transizione che porta a questa scena (se diversa da T); f: tratto minimo in flusso */
export interface SceneDef { id: string; label: string; body: { d: number; m: number; f: number }; tIn?: number }

/** scene in flusso in cui l'oggetto racconta il lavoro: il testo non lo attraversa */
export const PROTECT = new Set(['quaderno', 'video', 'progetti', 'contatti']);
/** tratto di scroll in cui la camera va verso l'oggetto della scena (in altezze di schermo); il video comprende la cassetta */
const MOVE: Record<string, number> = { quaderno: 0.7, video: 1.25, progetti: 0.7, cv: 1.45, contatti: 0.8 };
/** curriculum (scena 05): dopo la lettura, rivelazione sul monitor e i cinque gruppi di programmi */
export const CV_FLOW = { step: 0.16, group: 0.42 };
/** desktop: frazioni del tratto del curriculum */
export const CV_DESK = { type: 0.07, out: 0.09, show: 0.1, read0: 0.13, read: 0.38, free: 0.45, found: 0.5, tools: 0.56, toolsEnd: 0.97 };

export const SCENES: SceneDef[] = [
  { id: 'top', label: 'Apertura', body: { d: 2.5, m: 2.2, f: 2.2 } },
  { id: 'profilo', label: 'Chi sono', body: { d: 0.9, m: 1.6, f: 0.1 }, tIn: 1.6 },
  // tre lavori (ClimbCity, Gelavì, Carlyno): un tratto in più per ogni giro di pagina
  { id: 'quaderno', label: 'Quaderno', body: { d: 2.4, m: 2.4, f: 0.3 } },
  { id: 'video', label: 'Video', body: { d: 2.1, m: 2.0, f: 0.15 } },
  { id: 'progetti', label: 'Progetti', body: { d: 1.5, m: 0.9, f: 0.1 } },
  { id: 'cv', label: 'Curriculum', body: { d: 4.6, m: 2.6, f: 0.2 } },
  { id: 'contatti', label: 'Contatti', body: { d: 1.3, m: 1.2, f: 0.1 } },
];

/** lunghezza di una transizione tra due scene */
export const T = 0.9;

/** telefono: scene in flusso con la fascia visiva in alto */
export const FLOW_MQ = '(max-width: 820px) and (prefers-reduced-motion: no-preference)';
export const isFlow = () => typeof window !== 'undefined' && matchMedia(FLOW_MQ).matches;
/** altezza dell'intestazione (--head) e spazio tra la finestra dell'oggetto e il pannello di lettura */
export const HEAD = 64;
/** telefono: spazio in fondo alla fascia del quaderno per il comando "Apri il quaderno" (sotto il foglio) */
export const NB_CTRL = 56;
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
  const f: Record<string, number> = { profilo: 0.44, quaderno: 0.48, video: 0.44, progetti: 0.4, cv: 0.44 };
  if (id === 'quaderno') {
    // la doppia pagina intera (circa 3:2) larga quasi quanto lo schermo, più il comando "Apri il quaderno" sotto
    const need = (vw - 24) / 1.45 + NB_CTRL + 20;
    return HEAD + Math.round(Math.min(useful * 0.58, Math.max(useful * 0.4 * k, need)));
  }
  return HEAD + Math.round(useful * (f[id] ?? 0.44) * k);
}

/**
 * marks: posizioni di scroll interne alla scena (px). Curriculum: on0–on1 accensione del monitor, type0–type1 la sequenza
 * al prompt, out1 la risposta (nome, conteggio, CARICAMENTO), show (desktop) il testo del CV compare, read0–read1 lettura,
 * free monitor libero (barra 0 → 90 % da out1 a free, 90 → 100 % fino a found), found a 100 % i complici digitali con la
 * prima categoria, tools0–tools1 le categorie successive.
 */
export interface Seg { id: string; index: number; label: string; start: number; end: number; marks?: Record<string, number> }

export const stage = {
  vh: typeof window !== 'undefined' ? window.innerHeight : 800,
  segs: [] as Seg[],
  total: 0,
  byId: {} as Record<string, Seg>,
  flow: false,
  /** fascia visiva di ogni scena (solo in flusso) */
  band: [] as number[],
  /** in flusso: dove comincia il pannello di ogni scena (px dall'inizio della pagina) */
  panel: [] as number[],
};

function finish(vh: number) {
  stage.vh = vh;
  stage.total = stage.segs[stage.segs.length - 1].end;
  stage.byId = Object.fromEntries(stage.segs.map((s) => [s.id, s]));
  return stage;
}

/** in flusso: imposta le finestre e misura dove cominciano e finiscono le scene */
function computeFlow(vw: number, vh: number): boolean {
  const els = SCENES.map((s) => document.getElementById(s.id));
  if (els.some((e) => !e)) return false;
  const root = document.documentElement;
  const flat = root.classList.contains('flat');
  const R = SCENES.map((s) => (flat && s.id !== 'top' ? HEAD : bandPx(s.id, vw, vh)));
  // la prima scena resta ferma (sticky) per l'apertura e il volo nel muro; poi arriva la finestra di "Chi sono"
  const h0 = Math.round((SCENES[0].body.f + (SCENES[1].tIn ?? T)) * vh + HEAD);
  els[0]!.style.setProperty('--h0', `${h0}px`);
  const content = (i: number) => els[i]!.querySelector<HTMLElement>('.scene__content')!;
  const padB = (i: number) => parseFloat(getComputedStyle(content(i)).paddingBottom) || 0;
  // finestra: dall'intestazione al pannello, più il tratto in cui la camera va all'oggetto.
  // prevTop: dove sta (nello schermo) l'inizio della scena quando la precedente finisce
  let prevTop = HEAD;
  const cvTrack = Math.round((CV_FLOW.step * 2 + CV_FLOW.group * tools.length) * vh);
  SCENES.forEach((s, i) => {
    if (!i) return;
    const x = i === 1 ? 0 : Math.max(0, Math.round((MOVE[s.id] ?? 0.7) * vh - (prevTop - HEAD)));
    els[i]!.style.setProperty('--win', `${R[i] - HEAD + GAP + x}px`);
    els[i]!.style.setProperty('--edge', `${R[i] + GAP}px`);
    if (s.id === 'cv') els[i]!.style.setProperty('--track', `${cvTrack}px`);
    els[i]!.classList.toggle('is-protect', PROTECT.has(s.id) && !flat);
    prevTop = PROTECT.has(s.id) && !flat ? R[i] + GAP + padB(i) : HEAD;
  });
  const docMax = document.documentElement.scrollHeight - vh;
  stage.panel = [];
  const out: Seg[] = [];
  SCENES.forEach((s, i) => {
    if (i === 0) { out.push({ id: s.id, index: 0, label: s.label, start: 0, end: Math.round(s.body.f * vh) }); return; }
    const el = content(i), c = el.getBoundingClientRect();
    const top = c.top + scrollY, bottom = c.bottom + scrollY, last = bottom - padB(i);
    const edge = R[i] + GAP;
    stage.panel[i] = top;
    const start = Math.round(top - edge);
    let end = PROTECT.has(s.id) && !flat ? Math.round(last - edge) : Math.round(bottom - HEAD);
    let marks: Record<string, number> | undefined;
    if (s.id === 'cv') {
      const prevEnd = out[i - 1].end;
      const free = Math.round(bottom - HEAD), step = CV_FLOW.step * vh;
      // arrivo sul monitor, accensione e sequenza al prompt prima che il pannello del CV salga; la barra parte con il CV
      const D = start - prevEnd, at = (f: number) => prevEnd + Math.round(D * f);
      marks = {
        on0: at(0.36), on1: at(0.46), type0: at(0.47), type1: at(0.84), out1: at(0.94),
        read0: start, read1: Math.max(start + 1, Math.round(last - HEAD)), free,
        found: free + step, tools0: free + 2 * step, tools1: free + cvTrack - Math.round(0.12 * vh),
      };
      end = free + cvTrack;
    }
    if (i === SCENES.length - 1) end = Math.min(end, Math.max(start + 1, docMax));
    out.push({ id: s.id, index: i, label: s.label, start, end: Math.max(start + 1, end), marks });
  });
  stage.segs = out;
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
    const prev = Math.round(pos);
    if (i > 0) pos += (s.tIn ?? T) * vh;
    const start = Math.round(pos);
    pos += (mobile ? s.body.m : s.body.d) * vh;
    const end = Math.round(pos);
    let marks: Record<string, number> | undefined;
    if (s.id === 'cv') {
      const L = end - start, at = (f: number) => Math.round(start + L * f), D = CV_DESK;
      // accensione nella transizione; sequenza al prompt e risposta prima del testo del CV; barra durante la lettura
      marks = {
        on0: prev + Math.round((start - prev) * 0.5), on1: prev + Math.round((start - prev) * 0.9),
        type0: prev + Math.round((start - prev) * 0.9), type1: at(D.type), out1: at(D.out), show: at(D.show),
        read0: at(D.read0), read1: at(D.read), free: at(D.free), found: at(D.found),
        tools0: at(D.tools), tools1: at(D.toolsEnd),
      };
    }
    return { id: s.id, index: i, label: s.label, start, end, marks };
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

/*
 * Progetti su desktop: il tratto della scena (meno un margine all'inizio e alla fine) è diviso in parti uguali,
 * una per progetto nell'ordine della lista. projectAt: progetto in primo piano a una posizione di scroll;
 * projectY: dove portano il link diretto e il focus da tastiera (metà della sua parte).
 */
const projectSpan = () => { const s = seg('progetti'); return [s.start + stage.vh * 0.05, s.end - stage.vh * 0.05] as const; };
export function projectAt(y: number) {
  const [a, b] = projectSpan(), n = projectOrder.length;
  return Math.max(0, Math.min(n - 1, Math.floor(((y - a) / Math.max(1, b - a)) * n)));
}
export function projectY(k: number) {
  const [a, b] = projectSpan();
  return Math.round(a + ((k + 0.5) / projectOrder.length) * (b - a));
}
