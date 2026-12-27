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
import { tools, projectOrder, darioflix } from '../data/site';

/** tIn: lunghezza della transizione che porta a questa scena (se diversa da T); f: tratto minimo in flusso */
export interface SceneDef { id: string; label: string; body: { d: number; m: number; f: number }; tIn?: number }

/** scene in flusso in cui l'oggetto racconta il lavoro: il testo non lo attraversa */
// (curriculum: il monitor resta visibile sopra il testo, perché si accende e scrive mentre si legge)
export const PROTECT = new Set(['darioflix', 'quaderno', 'video', 'progetti', 'cv', 'contatti']);
/*
 * Telefono: un ritmo solo. Ogni azione animata (la camera che va all'oggetto, la cassetta che entra, l'accensione
 * della TV, il catalogo, un gruppo di programmi) dura BEAT altezze di schermo, in tutti i capitoli; i testi
 * scorrono con la lettura. (Con il dito la pagina si muove a DRAG, vedi touchPace.ts.)
 */
export const BEAT = 0.9;
/** tratto di scroll in cui la camera va verso l'oggetto della scena; il video comprende la cassetta (due azioni) */
const MOVE: Record<string, number> = { darioflix: BEAT, quaderno: BEAT, video: 2 * BEAT, progetti: BEAT, cv: BEAT, contatti: BEAT };
/** dopo il testo, l'oggetto resta da solo nella fascia prima che la camera riparta (anteprima nella TV, DVD) */
const HOLD: Record<string, number> = { video: 0.6 * BEAT, progetti: 0.4 * BEAT };
/** curriculum (scena 05): dopo la lettura, rivelazione sul monitor e i cinque gruppi di programmi */
export const CV_FLOW = { step: 0.25, group: 0.6 };
/** desktop: frazioni del tratto del curriculum */
export const CV_DESK = { on0: 0.03, on1: 0.08, type: 0.24, out: 0.28, read: 0.4, free: 0.47, found: 0.51, tools: 0.56, toolsEnd: 0.97 };
/**
 * Darioflix (scena 02), desktop: tratti in altezze di schermo. intro: accensione, disturbo e logo grande;
 * cat: il catalogo; item: un progetto. Sul telefono i progetti durano quanto il loro testo (misurato dalla pagina).
 * next: dall'ultimo 35 % di un progetto il riquadro "Prossimo progetto" conta 3, 2, 1 (solo con lo scroll).
 */
export const DF = { intro: 0.6, cat: 0.7, item: 1, reel: 2, puok: 1.5, tail: 0.1, next: 0.65 };
const DF_N = darioflix.items.length;
/** durata di ogni progetto (in altezze di schermo): i trailer ne hanno di più (Reflecto sei scene, PUOK cinque sequenze) */
const DF_LEN = darioflix.items.map((it) => (it.drawn === 'reflecto' ? DF.reel : it.drawn === 'puok' ? DF.puok : DF.item));
const DF_AT = DF_LEN.map((_, k) => DF_LEN.slice(0, k).reduce((a, b) => a + b, 0));
const DF_SUM = DF_LEN.reduce((a, b) => a + b, 0);

export const SCENES: SceneDef[] = [
  { id: 'top', label: 'Apertura', body: { d: 2.5, m: 2.2, f: 2.2 } },
  { id: 'profilo', label: 'Chi sono', body: { d: 0.9, m: 1.6, f: 0.1 }, tIn: 1.6 },
  // Darioflix: accensione della TV, catalogo, i quattro progetti in evidenza uno dopo l'altro
  { id: 'darioflix', label: 'Progetti in evidenza', body: { d: DF.intro + DF.cat + DF_SUM + DF.tail, m: 3, f: 0.2 } },
  // tre lavori (ClimbCity, Gelavì, Carlyno): un tratto in più per ogni giro di pagina
  { id: 'quaderno', label: 'Lavori grafici', body: { d: 2.4, m: 2.4, f: 0.3 } },
  { id: 'video', label: 'Video', body: { d: 2.1, m: 2.0, f: 0.15 } },
  { id: 'progetti', label: 'Altri progetti', body: { d: 1.5, m: 0.9, f: 0.1 } },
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
/*
 * Altezza stabile dello schermo (telefono): quella con le barre del browser aperte (100svh). Non cambia quando le
 * barre di Android compaiono o spariscono durante lo scroll, cambia ruotando. La usa solo Darioflix: fascia della TV,
 * camera, schermo sul vetro e punti di scroll restano gli stessi in discesa e in salita.
 */
let svhProbe: HTMLElement | null = null, svh = 0;
// (misura letta una volta per dimensione: si rilegge al resize, che con le sole barre restituisce lo stesso valore)
if (typeof window !== 'undefined') addEventListener('resize', () => { svh = 0; });
export function stableVh() {
  if (typeof document === 'undefined') return 800;
  if (svh) return svh;
  if (!svhProbe) {
    svhProbe = document.createElement('div');
    svhProbe.setAttribute('aria-hidden', 'true');
    svhProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
    document.body.appendChild(svhProbe);
  }
  const h = svhProbe.getBoundingClientRect().height;
  svh = h > 0 ? Math.round(h) : window.innerHeight;
  return svh;
}
/** fascia di una scena sul telefono; Darioflix con l'altezza stabile */
export const bandOf = (id: string, vw: number, vh: number) => bandPx(id, vw, id === 'darioflix' ? stableVh() : vh);

export function bandPx(id: string, vw: number, vh: number) {
  if (id === 'top') return vh;
  if (vw > vh) return Math.round(vh * 0.58);
  const k = (vh < 700 ? 0.88 : 1) * (textScale() > 1.15 ? 0.85 : 1);
  const useful = vh - HEAD;
  // Darioflix: il vetro (4:3) largo quanto lo schermo, subito sotto l'intestazione; sui telefoni bassi al massimo
  // poco più di metà dello spazio utile (il vetro allora si stringe, sempre intero e centrato)
  if (id === 'darioflix') return HEAD + Math.round(Math.min(vw * 0.75, useful * 0.56 * k));
  if (id === 'contatti') return HEAD + Math.round(Math.min(useful * 0.46 * k, vw * 0.74));
  const f: Record<string, number> = { profilo: 0.44, darioflix: 0.46, quaderno: 0.48, video: 0.44, progetti: 0.4, cv: 0.44 };
  if (id === 'quaderno') {
    // la doppia pagina intera (circa 3:2) larga quasi quanto lo schermo, più il comando "Apri il quaderno" sotto
    const need = (vw - 24) / 1.45 + NB_CTRL + 20;
    return HEAD + Math.round(Math.min(useful * 0.58, Math.max(useful * 0.4 * k, need)));
  }
  return HEAD + Math.round(useful * (f[id] ?? 0.44) * k);
}

/**
 * marks: posizioni di scroll interne alla scena (px). Curriculum: read0–read1 lettura del CV (visibile da subito);
 * on0–on1 accensione del monitor durante la lettura, type0–type1 la sequenza al prompt, out1 CARICAMENTO e la barra,
 * free monitor libero (barra al 100 %), found i complici digitali con la prima categoria, tools0–tools1 le altre.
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
  const R = SCENES.map((s) => (flat && s.id !== 'top' ? HEAD : bandOf(s.id, vw, vh)));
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
    const hold = i > 1 && !flat ? Math.round((HOLD[SCENES[i - 1].id] ?? 0) * vh) : 0;
    const x = i === 1 ? 0 : Math.max(0, Math.round((MOVE[s.id] ?? BEAT) * vh - (prevTop - HEAD))) + hold;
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
    if (!flat) end += Math.round((HOLD[s.id] ?? 0) * vh);
    let marks: Record<string, number> | undefined;
    if (s.id === 'cv') {
      const step = CV_FLOW.step * vh;
      // monitor libero: l'ultima riga del CV è passata sotto il bordo della fascia
      const free = PROTECT.has('cv') && !flat ? Math.round(last - edge) : Math.round(bottom - HEAD);
      // il pannello del CV entra dal fondo dello schermo: il PC si accende mentre si comincia a leggere,
      // la sequenza si digita nella prima parte della lettura, la barra arriva al 100 % a monitor libero
      // (la camera arriva sul PC al 60 % della transizione: l'accensione comincia dopo, a camera ferma)
      const enter = Math.round(top - vh), prevEnd = out[i - 1].end;
      const on0 = Math.max(prevEnd + Math.round(0.62 * (start - prevEnd)), enter + Math.round(0.04 * vh));
      const on1 = on0 + Math.round(0.25 * vh);
      const type1 = Math.max(on1 + Math.round(0.5 * vh), start + Math.round(0.4 * (free - start)));
      marks = {
        on0, on1, type0: on1, type1, out1: type1 + Math.round(0.05 * vh),
        read0: start, read1: Math.max(start + 1, free - Math.round(0.02 * vh)), free,
        found: free + Math.round(step * 0.6), tools0: free + 2 * step, tools1: free + cvTrack - Math.round(0.12 * vh),
      };
      end = free + cvTrack;
    }
    if (s.id === 'darioflix' && !flat) {
      // i progetti cominciano quando il loro testo arriva al bordo della fascia; prima l'accensione e il catalogo
      const items = [...el.querySelectorAll<HTMLElement>('.dfx__item')];
      const a = items.map((it) => Math.round(it.getBoundingClientRect().top + scrollY - edge));
      if (a.length === DF_N) {
        const c0 = Math.round(start + (a[0] - start) * DF.intro / (DF.intro + DF.cat));
        marks = { i0: start, c0, end: Math.max(a[DF_N - 1] + 1, end) };
        a.forEach((v, k) => { marks![`a${k + 1}`] = v; });
        // ultimo progetto (Reflecto): comincia dove si attiva (a4, dopo PUOK) e finisce quando la lettura della
        // scheda è finita, comandi compresi (il loro fondo al bordo della fascia). Lì finisce anche la scena e
        // comincia l'uscita verso il quaderno: confini della scena e del trailer coincidono, senza code.
        const last = items[DF_N - 1], nav = (last.querySelector('.dfx__nav') ?? last).getBoundingClientRect();
        const y1 = Math.round(nav.bottom + scrollY - edge);
        if (y1 > a[DF_N - 1]) { marks.end = y1; end = y1; }
      }
    }
    if (i === SCENES.length - 1) end = Math.min(end, Math.max(start + 1, docMax));
    out.push({ id: s.id, index: i, label: s.label, start, end: Math.max(start + 1, end), marks });
  });
  stage.segs = out;
  stage.band = R;
  return true;
}
/**
 * desktop con la scrivania: tratto di una scena il cui testo scorre (Chi sono), dal contenuto vero in altezze di
 * schermo; si rimisura a ogni refresh (caratteri caricati, nuova dimensione). Lo scorrimento è 1:1 con il testo.
 */
function readLen(id: string, vh: number) {
  const el = document.getElementById(id);
  const c = el?.querySelector<HTMLElement>('.scene__content');
  if (!el || !c || !document.documentElement.classList.contains('has-3d')) return 0;
  const over = c.scrollHeight - el.clientHeight;
  return over > 0 ? over / vh + 0.1 : 0;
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
    pos += (mobile ? s.body.m : (s.id === 'profilo' && readLen(s.id, vh)) || s.body.d) * vh;
    const end = Math.round(pos);
    let marks: Record<string, number> | undefined;
    if (s.id === 'darioflix') {
      const u = (x: number) => Math.round(start + x * vh);
      marks = { i0: start, c0: u(DF.intro), end: u(DF.intro + DF.cat + DF_SUM) };
      for (let k = 0; k < DF_N; k++) marks[`a${k + 1}`] = u(DF.intro + DF.cat + DF_AT[k]);
    }
    if (s.id === 'cv') {
      const L = end - start, at = (f: number) => Math.round(start + L * f), D = CV_DESK;
      // il CV si legge da subito; il PC si accende mentre si scorre il CV, la sequenza si digita durante la lettura,
      // la barra arriva al 100 % quando il testo ha lasciato l'inquadratura; poi i complici digitali
      void prev;
      marks = {
        on0: at(D.on0), on1: at(D.on1), type0: at(D.on1), type1: at(D.type), out1: at(D.out),
        read0: start, read1: at(D.read), free: at(D.free), found: at(D.found),
        tools0: at(D.tools), tools1: at(D.toolsEnd),
      };
    }
    return { id: s.id, index: i, label: s.label, start, end, marks };
  });
  return finish(vh);
}

computeLayout();

export const seg = (id: string) => stage.byId[id];

/*
 * Rotazione o nuova dimensione dello schermo: la pellicola si rimisura e la pagina torna nella stessa scena, allo
 * stesso punto (Stage). Finché non è sistemata (busy) lo scroll salta: chi reagisce all'uscita da una scena aspetta
 * con whenSettled e poi guarda dov'è davvero (il video non si ferma ruotando il telefono).
 */
export const settle = { busy: false };
let waiting: (() => void)[] = [];
export function whenSettled(fn: () => void) { if (settle.busy) waiting.push(fn); else fn(); }
export function settled() {
  settle.busy = false;
  const w = waiting;
  waiting = [];
  w.forEach((f) => f());
}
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

/*
 * Darioflix: dove siamo nella scena a una posizione di scroll (stessa regola su desktop e telefono, dai marks).
 *  pre: prima della scena (TV spenta); intro (k 0 → 1): accensione, logo grande, poi il logo va nell'angolo;
 *  cat: il catalogo; item: il progetto n (1–4) con l'avanzamento f nel suo tratto.
 */
export type DfPhase = 'pre' | 'intro' | 'cat' | 'item';
export interface DfState { phase: DfPhase; k: number; n: number; f: number }
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const dfMarks = () => {
  const m = seg('darioflix')?.marks;
  if (!m || m.a1 === undefined) return null;
  const a = Array.from({ length: DF_N }, (_, k) => m[`a${k + 1}`]);
  return { i0: m.i0, c0: m.c0, a, end: m.end };
};
export function dfAt(y: number): DfState {
  const m = dfMarks();
  if (!m || y < m.i0) return { phase: 'pre', k: 0, n: 0, f: 0 };
  if (y < m.c0) return { phase: 'intro', k: clamp01((y - m.i0) / Math.max(1, m.c0 - m.i0)), n: 0, f: 0 };
  if (y < m.a[0]) return { phase: 'cat', k: clamp01((y - m.c0) / Math.max(1, m.a[0] - m.c0)), n: 0, f: 0 };
  const b = [...m.a, m.end];
  for (let k = DF_N - 1; k >= 0; k--) {
    if (y < b[k]) continue;
    return { phase: 'item', k: 1, n: k + 1, f: clamp01((y - b[k]) / Math.max(1, b[k + 1] - b[k])) };
  }
  return { phase: 'cat', k: 1, n: 0, f: 0 };
}
/** riquadro "Prossimo progetto": la cifra (3, 2, 1) o 0 se non c'è. Solo nei primi tre progetti, solo con lo scroll */
export function dfCount(s: DfState) {
  if (s.phase !== 'item' || s.n >= DF_N || s.f < DF.next) return 0;
  const step = (1 - DF.next) / 3;
  return s.f < DF.next + step ? 3 : s.f < DF.next + 2 * step ? 2 : 1;
}
/** dove porta la pagina: 0 il catalogo, n (1–4) l'inizio del progetto n */
export function dfTarget(n: number) {
  const m = dfMarks();
  if (!m) return seg('darioflix').start + 1;
  if (n <= 0) return Math.round(m.c0 + (m.a[0] - m.c0) * 0.5);
  const b = [...m.a, m.end], k = Math.min(DF_N, n) - 1;
  return Math.round(b[k] + (b[k + 1] - b[k]) * 0.06) + 1;
}
