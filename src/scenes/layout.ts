/*
 * Regia delle scene. Il sito è un'unica scena fissa (stage): lo scroll nativo scorre una "pellicola" (reel)
 * e ogni tratto della pellicola corrisponde a una scena o a una transizione.
 * Lunghezze in altezze di schermo. Le posizioni in px si ricalcolano a ogni resize (refreshInit).
 */
/** tIn: lunghezza della transizione che porta a questa scena (se diversa da T) */
export interface SceneDef { id: string; label: string; body: { d: number; m: number }; tIn?: number }

export const SCENES: SceneDef[] = [
  { id: 'top', label: 'Apertura', body: { d: 2.5, m: 2.2 } },
  { id: 'profilo', label: 'Chi sono', body: { d: 0.9, m: 1.6 }, tIn: 1.6 },
  { id: 'quaderno', label: 'Quaderno', body: { d: 1.8, m: 1.8 } },
  { id: 'video', label: 'Video', body: { d: 2.1, m: 2.0 } },
  { id: 'progetti', label: 'Progetti', body: { d: 0.9, m: 0.9 } },
  { id: 'cv', label: 'Curriculum', body: { d: 2.2, m: 2.6 } },
  { id: 'contatti', label: 'Contatti', body: { d: 0.5, m: 0.5 } },
];

/** lunghezza di una transizione tra due scene */
export const T = 0.9;

export interface Seg { id: string; index: number; label: string; start: number; end: number }

export const stage = {
  vh: typeof window !== 'undefined' ? window.innerHeight : 800,
  segs: [] as Seg[],
  total: 0,
  byId: {} as Record<string, Seg>,
};

export function computeLayout() {
  const vh = window.innerHeight;
  const mobile = window.innerWidth <= 820;
  let pos = 0;
  stage.segs = SCENES.map((s, i) => {
    if (i > 0) pos += (s.tIn ?? T) * vh;
    const start = Math.round(pos);
    pos += (mobile ? s.body.m : s.body.d) * vh;
    return { id: s.id, index: i, label: s.label, start, end: Math.round(pos) };
  });
  stage.vh = vh;
  stage.total = Math.round(pos);
  stage.byId = Object.fromEntries(stage.segs.map((s) => [s.id, s]));
  return stage;
}

computeLayout();

export const seg = (id: string) => stage.byId[id];
/** scena attiva per una posizione di scroll: il cambio avviene a metà transizione, quando il retino copre tutto */
export function sceneAt(y: number): number {
  const s = stage.segs;
  for (let i = 0; i < s.length - 1; i++) if (y < (s[i].end + s[i + 1].start) / 2) return i;
  return s.length - 1;
}
