/*
 * Regia della scrivania. Ogni scena ha un'inquadratura; lo scroll nativo sposta la camera lungo la pellicola:
 *  - nel tratto di una scena la camera resta sull'oggetto (con un lento carrello in avanti)
 *  - nelle transizioni la camera vola da un oggetto all'altro con un arco
 * Le animazioni degli oggetti dipendono solo dalla posizione di scroll: funzionano anche all'indietro.
 * React non viene coinvolto: il ciclo di disegno legge window.scrollY e scrive sul canvas e su pochi stili.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { stage, bandOf, HEAD, NB_CTRL, GAP, dfAt, type DfState } from '../scenes/layout';
import { buildWorld, bendLeaf, type World, LEAF } from './world';
import { vcrDisplay, MONITOR_OFF, type MonitorState } from './textures';
import { NB_OPEN, flipRange, pageAt, pageRest } from './nbTimeline';
import { tools as TOOLS } from '../data/site';
import * as B from './board';
import { HERO_T, heroP } from '../animations/heroTiming';
import { PRESENT, DVD } from './dvdPile';
import { previewHost } from '../lib/variant';

type V3 = [number, number, number];
/** fit: l'oggetto (larghezza, altezza) deve stare nello schermo: la distanza si calcola dalle proporzioni */
/** frac: quota dello schermo per l'oggetto [larghezza, altezza] in orizzontale, poi in verticale */
interface Shot { pos: V3; look: V3; sx: number; sy?: number; mobileK?: number; fit?: [number, number]; frac?: [number, number, number, number] }

/* inquadrature, nell'ordine delle scene. sx sposta l'oggetto a destra per lasciare spazio al testo */
const SHOTS: Record<string, Shot> = {
  top: { pos: [0, 40, 356], look: [0, 40, 0], sx: 0, mobileK: 1 },
  // Chi sono: il fascicolo aperto riempie la metà destra (il testo sale a sinistra)
  // fascicolo visto quasi dall'alto (~25° dalla verticale): le righe del dossier si leggono senza scorcio
  profilo: { pos: [-33, 89, 71], look: [-36, 0, 30], sx: 0.23, fit: [46, 27], frac: [0.41, 0.58, 0.9, 0.32] },
  // quaderno: dall'alto, quasi in pianta, per leggere le pagine
  quaderno: { pos: [26, 68, 66], look: [26, 0, 33], sx: 0, sy: -0.09, mobileK: 1.95 },
  video: { pos: [-46, 44, 108], look: [-62, 27, -16], sx: 0.2 },
  progetti: { pos: [50.8, 64.4, 111.6], look: [72, 4, 30], sx: 0.17 },
  // curriculum: davanti al monitor, abbastanza vicino da leggere lo schermo
  cv: { pos: [36, 38, 62], look: [57, 21, -12], sx: 0.2, mobileK: 1.3 },
  // curriculum, dopo la lettura: il PC al centro, di fronte; sotto la didascalia della categoria
  cvClose: { pos: [35.6, 27, 74], look: [55.3, 17.5, -13.7], sx: 0, sy: 0 },
  // finale: davanti alla bacheca appesa al muro, il testo a sinistra
  // finale: si arriva larghi (bacheca con TV e monitor sotto), poi scorrendo la camera si avvicina alla bacheca
  contatti: { pos: [0, 79, 120], look: [0, 58, -88], sx: 0.17, sy: 0, fit: B.BOARD.size, frac: [0.36, 0.5, 0.8, 0.3] },
  contattiClose: { pos: [0, 79, 120], look: [0, 78, -88], sx: 0.17, sy: 0, fit: B.BOARD.size, frac: [0.56, 0.78, 0.97, 0.36] },
};

/*
 * Telefono (scene in flusso): la stanza riempie lo schermo dietro alla pagina; l'oggetto sta nella fascia in alto,
 * sopra il pannello di lettura.
 * Ogni oggetto ha un'inquadratura sua: centro (look), direzione della camera (dir) e ingombro da far stare
 * nella fascia (fit, larghezza × altezza), con un margine. Il quaderno si inquadra una pagina alla volta.
 */
interface FlowShot { look: V3; dir: V3; fit: [number, number] }
const FLOW: Record<string, FlowShot> = {
  // quasi dall'alto (~20° dalla verticale), per leggere il dossier
  profilo: { look: [-36, 0.3, 30], dir: [0.04, 1, 0.36], fit: [50, 36] },
  quaderno: { look: [26.1, 1.4, 32], dir: [0, 1, 0.49], fit: [21.4, 26.5] },
  video: { look: [-65.5, 30, -14.6], dir: [0.13, 0.16, 1], fit: [50, 41] },
  progetti: { look: [75, 12.5, 41], dir: [-0.11, 0.71, 0.69], fit: [14, 19.5] },
  // PC: inquadrato sul vetro (la scocca può uscire ai lati), il testo del terminale si legge sul telefono
  cv: { look: [55.3, 22.4, -13.7], dir: [-0.22, 0.14, 1], fit: [33, 28] },
  contatti: { look: [0, 78, -88], dir: [0, 0.01, 1], fit: [84, 54.6] },
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Where { a: number; b: number; t: number; p: number }
/** dove siamo sulla pellicola: scena a (con avanzamento p) o transizione a → b (con t) */
function locate(y: number): Where {
  const s = stage.segs;
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && y < s[i].start) {
      const t = (y - s[i - 1].end) / Math.max(1, s[i].start - s[i - 1].end);
      return { a: i - 1, b: i, t: clamp01(t), p: 1 };
    }
    if (y <= s[i].end) return { a: i, b: i, t: 0, p: clamp01((y - s[i].start) / Math.max(1, s[i].end - s[i].start)) };
  }
  return { a: s.length - 1, b: s.length - 1, t: 0, p: 1 };
}

export function startDesk(canvas: HTMLCanvasElement): () => void {
  const mobile = () => innerWidth <= 820;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile() ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // tone mapping neutro (Khronos PBR Neutral): toni morbidi senza spostare tinte e saturazione di loghi, foto e copertine
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const W: World = buildWorld(mobile());
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 1200);

  /* ---- dimensioni ---- */
  let vw = 0, vh = 0, lastR = -1;
  const resize = () => {
    vw = canvas.clientWidth; vh = canvas.clientHeight; lastR = -1;
    renderer.setSize(vw, vh, false);
    renderer.setScissorTest(false);
    camera.aspect = vw / vh;
    camera.fov = vw / vh < 0.8 ? 52 : vw / vh < 1.2 ? 44 : 35;
    camera.updateProjectionMatrix();
    dirty = true;
  };

  /* ---- quaderno sul telefono: la pagina la sceglie la scena (posizione di scroll), una alla volta ---- */
  const nb = { v: pageRest(0) };
  const onNbGo = (e: Event) => {
    gsap.to(nb, { v: pageRest((e as CustomEvent<number>).detail), duration: 0.9, ease: 'power2.inOut', onUpdate: () => { dirty = true; } });
  };

  /* ---- TV: "Guarda il video" avvicina la camera, di fronte allo schermo ---- */
  const tvZoom = { v: 0 };
  const onTvZoom = (e: Event) => {
    const on = !!(e as CustomEvent<boolean>).detail;
    gsap.to(tvZoom, {
      v: on ? 1 : 0, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : on ? 0.8 : 0.5, ease: 'power2.inOut',
      onUpdate: () => { dirty = true; },
      onComplete: () => { if (on) window.dispatchEvent(new CustomEvent('desk:tvzoomed')); },
    });
  };
  const tvC = new THREE.Vector3(), tvN = new THREE.Vector3(), tvQ = new THREE.Quaternion();
  /*
   * Inquadratura frontale della TV: camera davanti al vetro (36 × 27, 4:3). Telefono: il vetro largo quanto lo
   * schermo, alto al massimo lo spazio tra l'intestazione e il pannello di lettura; la scocca può uscire dai bordi
   * (si taglia solo quella, mai il vetro). Desktop: circa metà schermo, a destra del testo.
   */
  const tvClose = (R: number) => {
    W.tv.screen.updateWorldMatrix(true, false);
    W.tv.screen.getWorldPosition(tvC);
    tvN.set(0, 0, 1).applyQuaternion(W.tv.screen.getWorldQuaternion(tvQ)).normalize();
    const flow = stage.flow;
    const fov = flow ? fovFor(R) : camera.fov, aspect = flow ? vw / R : vw / vh;
    const top = HEAD + 2, bottom = R + GAP - 2;
    // (un filo di margine ai lati: la proiezione del vetro è un poco più larga del centro)
    const target = flow ? Math.min(vw - 12, (bottom - top) / 0.75) : Math.min(vw * 0.46, (vh * 0.62) / 0.75);
    const d = 36 / ((target / vw) * 2 * Math.tan((fov * Math.PI) / 360) * aspect);
    return { pos: tvC.clone().addScaledVector(tvN, d), look: tvC.clone(), sx: flow ? 0 : 0.2, sy: flow ? (R / 2 - (top + bottom) / 2) / R : 0 };
  };
  /*
   * Darioflix sul telefono: il vetro (36 × 27) a tutta larghezza subito sotto l'intestazione, la cornice fuori
   * campo; il contenuto 16:9 resta intero e centrato nel vetro. R è la fascia di Darioflix, alta quanto il vetro e
   * misurata sull'altezza stabile (non segue le barre del browser). Un filo di sovrapposizione ai lati evita che
   * la cornice affiori. Sui telefoni bassi il vetro è limitato dall'altezza e resta centrato.
   */
  const dfFramed = (R: number) => {
    W.tv.screen.updateWorldMatrix(true, false);
    W.tv.screen.getWorldPosition(tvC);
    tvN.set(0, 0, 1).applyQuaternion(W.tv.screen.getWorldQuaternion(tvQ)).normalize();
    const fov = fovFor(R), aspect = vw / R, gh = R - HEAD;
    const target = Math.min(vw, gh / 0.75) + 2;
    const d = 36 / ((target / vw) * 2 * Math.tan((fov * Math.PI) / 360) * aspect);
    // (il vetro sta 0,6 davanti al centro della scocca: distanza e mira si misurano sul suo piano)
    const g = tvC.clone().addScaledVector(tvN, 0.6);
    return { pos: g.clone().addScaledVector(tvN, d), look: g, sx: 0, sy: (R / 2 - (HEAD + gh / 2)) / R };
  };
  /*
   * Darioflix (desktop): la TV di fronte, il vetro grande. mix 0: catalogo, TV al centro (con il videoregistratore
   * sotto); mix 1: progetto, TV a sinistra e il testo a destra. Sul telefono la stessa inquadratura del video (tvClose).
   */
  const dfShot = (mix: number) => {
    W.tv.screen.updateWorldMatrix(true, false);
    W.tv.screen.getWorldPosition(tvC);
    tvN.set(0, 0, 1).applyQuaternion(W.tv.screen.getWorldQuaternion(tvQ)).normalize();
    const w0 = Math.min(vw * 0.44, (vh * 0.5) / 0.75), w1 = Math.min(vw * 0.38, (vh * 0.58) / 0.75);
    const target = w0 + (w1 - w0) * mix;
    const d = 36 / ((target / vw) * 2 * Math.tan((camera.fov * Math.PI) / 360) * (vw / vh));
    return { pos: tvC.clone().addScaledVector(tvN, d), look: tvC.clone(), sx: -0.22 * mix, sy: 0.05 * (1 - mix) };
  };
  /** desktop: quanto la TV è già spostata a sinistra (dal catalogo al primo progetto, poi resta) */
  let dfMix = 0;
  const dfMixAt = (y: number) => {
    const m = stage.byId.darioflix?.marks;
    if (!m) return 0;
    const t = range(y, m.a1 - 0.3 * vh, m.a1 + 0.08 * vh);
    return t * t * (3 - 2 * t);
  };

  /*
   * PC da vicino (desktop, programmi): il monitor al centro, grande quanto lo permette lo schermo; il vetro si legge,
   * la cornice resta intera sotto l'intestazione. La didascalia della categoria va di lato (placeCap).
   */
  const pcC = new THREE.Vector3(), pcN = new THREE.Vector3(), pcQ = new THREE.Quaternion();
  const pcClose = () => {
    W.monitor.screen.updateWorldMatrix(true, false);
    W.monitor.screen.getWorldPosition(pcC);
    pcN.set(0, 0, 1).applyQuaternion(W.monitor.screen.getWorldQuaternion(pcQ)).normalize();
    // px per unità: vetro 30,5 × 23; cornice da 16,5 sopra a 19,5 sotto il centro del vetro
    const room = vh - HEAD - 24;
    const k = Math.min((vh * 0.55) / 23, (vw * 0.4) / 30.5, room / 36);
    const d = vh / (k * 2 * Math.tan((camera.fov * Math.PI) / 360));
    const center = HEAD + 10 + 16.5 * k + Math.max(0, room - 36 * k) / 2;
    return { pos: pcC.clone().addScaledVector(pcN, d), look: pcC.clone(), sx: 0, sy: (vh / 2 - center) / vh };
  };

  /* ---- fascia visiva (telefono): campo visivo continuo tra apertura a tutto schermo e fasce più basse ---- */
  const fovFor = (R: number) => 44 + 8 * range(R / vh, 0.6, 1);
  /*
   * Quaderno: in ogni posa di lettura la doppia pagina intera (margini esterni, quattro angoli e spirale), centrata
   * nello spazio libero sopra i comandi. Telefono: la fascia sopra "Apri il quaderno", camera quasi dall'alto.
   * Desktop: tra il titolo e i pulsanti Precedente / Successivo. La camera è allineata al quaderno; distanza e
   * centraggio si ricavano proiettando gli angoli reali, alla larghezza e all'altezza disponibili.
   */
  const fitCam = new THREE.PerspectiveCamera(45, 1, 1, 1200);
  let nbKey = '', nbShot: { pos: THREE.Vector3; look: THREE.Vector3; sx: number; sy: number } | null = null;
  /** asse x del quaderno nel mondo: la camera segue la spirale mentre la copertina si apre */
  const nbAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(W.notebook.group.quaternion);
  /** desktop: spazio libero tra titolo e comandi, misurato sulla scena (non cambia mentre si scorre) */
  const nbArea = () => {
    const sc = document.getElementById('quaderno'), h = sc?.querySelector('.shead')?.lastElementChild, c = sc?.querySelector('.nbk__ctl');
    const o = sc?.getBoundingClientRect().top ?? 0;
    const top = h ? h.getBoundingClientRect().bottom - o + 18 : vh * 0.36, bottom = c ? c.getBoundingClientRect().top - o - 18 : vh - 100;
    const rail = document.querySelector('.rail')?.getBoundingClientRect().left ?? vw - 60;
    return { top, bottom, left: 60, right: Math.min(vw - 60, rail - 24) };
  };
  const nbFrame = (R: number, flowMode: boolean) => {
    const key = `${vw}x${vh}x${R}x${flowMode}`;
    if (nbShot && key === nbKey) return { pos: nbShot.pos.clone(), look: nbShot.look.clone(), sx: nbShot.sx, sy: nbShot.sy };
    const g = W.notebook.group;
    g.updateWorldMatrix(true, false);
    // ingombro aperto in coordinate del quaderno: pagina sinistra girata, spirale, pagina destra, spessore e anelli
    const pts: THREE.Vector3[] = [];
    for (const x of [-32.6, 11.3]) for (const y of [0, 3]) for (const z of [-15, 15]) pts.push(g.localToWorld(new THREE.Vector3(x, y, z)));
    const look = g.localToWorld(new THREE.Vector3(-10.65, 1.5, 0));
    const dir = new THREE.Vector3(0, 1, flowMode ? 0.24 : 0.36).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const A = flowMode ? { top: HEAD + 10, bottom: R - NB_CTRL - 8, left: 10, right: vw - 10 } : nbArea();
    const { top, bottom } = A, Wt = A.right - A.left, Ht = Math.max(40, bottom - top);
    fitCam.fov = flowMode ? fovFor(R) : camera.fov; fitCam.aspect = vw / R; fitCam.updateProjectionMatrix();
    const v = new THREE.Vector3();
    const measure = (d: number) => {
      fitCam.position.copy(look).addScaledVector(dir, d); fitCam.lookAt(look); fitCam.updateMatrixWorld();
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of pts) {
        v.copy(p).project(fitCam);
        const x = ((v.x + 1) / 2) * vw, y = ((1 - v.y) / 2) * R;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return { x0, x1, y0, y1 };
    };
    let d = 80, b = measure(d);
    for (let it = 0; it < 6; it++) { d *= Math.max((b.x1 - b.x0) / Wt, (b.y1 - b.y0) / Ht); b = measure(d); }
    nbKey = key;
    nbShot = { pos: look.clone().addScaledVector(dir, d), look, sx: ((A.left + A.right) / 2 - (b.x0 + b.x1) / 2) / vw, sy: ((b.y0 + b.y1) / 2 - (top + bottom) / 2) / R };
    return { pos: nbShot.pos.clone(), look: nbShot.look.clone(), sx: nbShot.sx, sy: nbShot.sy };
  };

  const flowShot = (id: string) => {
    const R = bandOf(id, vw, vh);
    if (id === 'quaderno') return nbFrame(R, true);
    if (id === 'darioflix') return dfFramed(R);
    const f = FLOW[id];
    const look = new THREE.Vector3(...f.look), dir = new THREE.Vector3(...f.dir).normalize();
    const tan = Math.tan((fovFor(R) * Math.PI) / 360), aspect = vw / R, usable = (R - HEAD) / R;
    const d = Math.max(f.fit[0] / (0.92 * 2 * tan * aspect), f.fit[1] / (0.86 * 2 * tan * usable));
    // l'oggetto sta al centro della fascia sotto l'intestazione
    return { pos: look.clone().addScaledVector(dir, d), look, sx: 0, sy: -HEAD / (2 * R) };
  };

  /* ---- inquadratura per scena, adattata al telefono ---- */
  const shotOf = (i: number, key?: string) => {
    if (stage.flow && i > 0 && !key && (FLOW[stage.segs[i]?.id] || stage.segs[i]?.id === 'darioflix')) return flowShot(stage.segs[i].id);
    if (!stage.flow && !key && stage.segs[i]?.id === 'darioflix') return dfShot(dfMix);
    if (!stage.flow && !key && stage.segs[i]?.id === 'quaderno' && vw / vh >= 1.05) {
      // desktop: arrivo sul quaderno chiuso, già centrato; aprendosi la camera scivola sulla spirale (doppia pagina)
      const s = nbFrame(vh, false);
      s.pos.addScaledVector(nbAxis, 10.6); s.look.addScaledVector(nbAxis, 10.6);
      return s;
    }
    const s = SHOTS[key ?? stage.segs[i]?.id ?? 'top'] ?? SHOTS.top;
    const pos = new THREE.Vector3(...s.pos), look = new THREE.Vector3(...s.look);
    let sx = s.sx, sy = s.sy ?? 0;
    if (vw / vh < 1.05) {
      // schermo verticale: oggetto in alto e centrato, camera un po' più lontana
      pos.sub(look).multiplyScalar(s.mobileK ?? 1.32).add(look);
      sx = 0; sy = i === 0 ? 0 : 0.2;
    } else if (s.sy !== undefined) {
      sy = s.sy;
    }
    if (s.fit) {
      // distanza dalla quota di schermo voluta (frac): in orizzontale l'oggetto sta a destra, in verticale in alto
      const land = vw / vh >= 1.05;
      const tan = Math.tan((camera.fov * Math.PI) / 360), aspect = vw / vh;
      const f = s.frac ?? [0.5, 0.7, 0.9, 0.33];
      const d = Math.max(s.fit[0] / ((land ? f[0] : f[2]) * 2 * tan * aspect), s.fit[1] / ((land ? f[1] : f[3]) * 2 * tan));
      pos.sub(look).setLength(d).add(look);
    }
    return { pos, look, sx, sy };
  };

  /* ---- stato ---- */
  let ys = scrollY, lastTarget = scrollY, dirty = true, raf = 0, t0 = performance.now();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), sx: 0, sy: 0 };
  let tvOn = false, ledOn = false;
  /** elemento della pagina usato a ogni fotogramma: si cerca una volta e di nuovo solo se è stato rimontato */
  const live = (sel: string) => {
    let el: HTMLElement | null = null;
    return () => (el?.isConnected ? el : (el = document.querySelector<HTMLElement>(sel)));
  };
  const tvEl = live('.tvscreen');

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (e.clientX / innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / innerHeight - 0.5) * 2;
  };

  /* ---- DVD scelto: si sfila se ne ha uno sopra, sale oltre le altre custodie e vola verso la camera ----
   * Percorsi deterministici (dvdPile): all'andata e al ritorno la custodia ripassa sulla stessa strada.
   * Una sola custodia alla volta è fuori posto: prima rientra la precedente, poi esce la nuova. */
  const P = W.pile;
  const prog = W.dvds.map(() => ({ t: 0 }));
  const restY = W.dvds.map((_, k) => P.rest(k).pos.y);
  const dvdIndex = (id: string | null | undefined) => Math.max(0, W.dvds.findIndex((d) => d.id === id));
  const present = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  const presentDir = new THREE.Vector3();
  const pose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  const presentFor = () => {
    if (stage.flow) presentDir.set(...FLOW.progetti.dir);
    else presentDir.set(...SHOTS.progetti.pos).sub(P.area).sub(PRESENT);
    P.presentPose(presentDir, present);
    // desktop: la custodia scelta viene incontro al visitatore (sul telefono la camera la inquadra già da vicino)
    if (!stage.flow) present.pos.addScaledVector(presentDir.normalize(), 16);
    return present;
  };
  /** posa di ogni custodia con la custodia k a t (le altre ferme): usata anche dai test */
  const poseAll = (k: number, t: number) => W.dvds.map((_, i) => {
    const out = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
    if (i === k && t > 0) return P.path(i, t, presentFor(), out);
    const j = P.support(i);
    return P.rest(i, j === k ? P.slideAt(j, t) : 0, out);
  });
  let dvdKey = '';
  /**
   * show: 1 nella scena dei progetti, 0 fuori. Uscendo la custodia scelta rientra nella pila (sulla stessa strada),
   * tornando ne esce di nuovo: non resta sospesa davanti alle altre scene.
   */
  const poseDvds = (show: number) => {
    const key = prog.map((p) => p.t.toFixed(4)).join() + stage.flow + show.toFixed(3);
    if (key === dvdKey) return false;
    dvdKey = key;
    presentFor();
    const tOf = (k: number) => prog[k].t * show;
    W.dvds.forEach((d, k) => {
      const t = tOf(k);
      if (t > 0) P.path(k, t, present, pose);
      else { const j = P.support(k); P.rest(k, j === undefined ? 0 : P.slideAt(j, tOf(j)), pose); }
      d.mesh.position.copy(pose.pos); d.mesh.quaternion.copy(pose.quat);
      d.contact.position.x = pose.pos.x; d.contact.position.z = pose.pos.z;
      (d.contact.material as THREE.MeshBasicMaterial).opacity = 0.55 * clamp01(1 - (pose.pos.y - restY[k]) / 5);
    });
    return true;
  };
  let dvdTl: gsap.core.Timeline | null = null;
  let selected = dvdIndex(document.querySelector('.pindex__row.is-sel')?.getAttribute('href')?.slice(1) ?? W.dvds[0].id);
  const select = (k: number, instant = false) => {
    selected = k;
    dvdTl?.kill();
    if (instant) { prog.forEach((p, i) => { p.t = i === k ? 1 : 0; }); return; }
    const tl = gsap.timeline();
    prog.forEach((p, i) => { if (i !== k && p.t > 0) tl.to(p, { t: 0, duration: 0.05 + 0.55 * p.t, ease: 'none' }, 0); });
    if (prog[k].t < 1) tl.to(prog[k], { t: 1, duration: 0.05 + 0.85 * (1 - prog[k].t), ease: 'none' }, '>');
    dvdTl = tl;
  };
  const onDvd = (e: Event) => { const k = dvdIndex((e as CustomEvent<string>).detail); if (k !== selected || prog[k].t < 1) select(k); };
  select(selected, true);
  if (previewHost) (window as unknown as Record<string, unknown>).__dvd = {
    n: W.dvds.length, ids: W.dvds.map((d) => d.id), half: [DVD.w / 2, DVD.t / 2, DVD.l / 2],
    poses: (k: number, t: number) => poseAll(k, t).map((p) => [p.pos.x, p.pos.y, p.pos.z, p.quat.x, p.quat.y, p.quat.z, p.quat.w]),
    live: () => W.dvds.map((d) => [d.mesh.position.x, d.mesh.position.y, d.mesh.position.z, d.mesh.quaternion.x, d.mesh.quaternion.y, d.mesh.quaternion.z, d.mesh.quaternion.w]),
    prog: () => prog.map((p) => p.t),
    leaves: () => W.notebook.leaves.map((l) => [+l.angle.toFixed(3), +(l.curl ?? 0).toFixed(3)]),
    setLight: (i: number, v: number) => { let k = 0; W.scene.traverse((l) => { if ((l as THREE.Light).isLight && k++ === i) (l as THREE.Light).intensity = v; }); dirty = true; },
    lights: () => { const o: unknown[] = []; W.scene.traverse((l) => { if ((l as THREE.Light).isLight) o.push([l.type, (l as THREE.Light).color.getHexString(), +(l as THREE.Light).intensity.toFixed(2), l.getWorldPosition(new THREE.Vector3()).toArray().map(Math.round)]); }); return o; },
    info: () => ({ calls: renderer.info.render.calls, tri: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, programs: renderer.info.programs?.length, dpr: renderer.getPixelRatio(), size: renderer.getSize(new THREE.Vector2()).toArray() }),
    cam: () => ({ pos: camera.position.toArray(), fov: camera.fov, aspect: camera.aspect, view: camera.view, zoom: camera.zoom }),
    /** angoli della custodia k sullo schermo (pixel CSS) */
    screen: (k: number) => {
      const d = W.dvds[k].mesh, out: number[][] = [];
      camera.updateMatrixWorld();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        const v = new THREE.Vector3(sx * DVD.w / 2, sy * DVD.t / 2, sz * DVD.l / 2).applyQuaternion(d.quaternion).add(d.position).project(camera);
        out.push([(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]);
      }
      return out;
    },
  };

  /* ---- parete: trema mentre il DVD si apre, poi al centro si apre un buco e i pezzi volano verso la camera ---- */
  const tmp = { m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), e: new THREE.Euler() };
  // tempi nel tratto della prima scena (0 → 1): il tremore accompagna l'apertura dell'anta, lo scoppio segue
  // il muro esplode quando il disco comincia a girare (ultimo tratto dell'apertura); poco prima trema
  const SHAKE: [number, number] = [heroP(HERO_T.spin - 0.8), heroP(HERO_T.spin + 0.1)], BURST: [number, number] = [heroP(HERO_T.spin), 0.97];
  let lastWall = -1;
  /** b: avanzamento dello scoppio (0 → 1); shake: ampiezza del tremore; now: per il tremore nel tempo */
  const wallAt = (b: number, shake: number, now: number) => {
    const key = b + shake * 1000;
    if (shake <= 0 && Math.abs(key - lastWall) < 1e-4) return false;
    lastWall = key;
    const wm = W.wall, tt = now / 1000;
    wm.base.forEach((m, i) => {
      const k = range(b, wm.start[i], wm.start[i] + 0.5);
      m.decompose(tmp.p, tmp.q, tmp.s);
      if (k > 0) {
        const v = wm.vel[i], sp = wm.spin[i], kk = k * k;
        tmp.p.x += v.x * k; tmp.p.y += v.y * k - 30 * kk; tmp.p.z += v.z * k;
        tmp.e.set(sp.x * k, sp.y * k, sp.z * k);
        tmp.q.setFromEuler(tmp.e);
        // il mattone si stacca come una lastra sottile: la galleria resta scavata nello spessore
        tmp.s.z = 2.4 + (tmp.s.z - 2.4) * (1 - Math.min(1, k * 8));
        tmp.p.z += wm.depth / 2 - 1.2;
        tmp.s.multiplyScalar(1 - smooth(range(k, 0.5, 1)));
      } else if (shake > 0 && wm.near[i] > 0) {
        // i mattoni vicini al futuro buco vibrano e sporgono un poco
        const a = shake * wm.near[i];
        tmp.p.x += Math.sin(tt * 41 + i * 1.7) * 0.25 * a;
        tmp.p.y += Math.cos(tt * 37 + i * 2.3) * 0.25 * a;
        tmp.p.z += (Math.sin(i * 12.9898) * 0.5 + 0.5) * 1.4 * a;
      }
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      wm.mesh.setMatrixAt(i, tmp.m);
    });
    wm.mesh.instanceMatrix.needsUpdate = true;
    // schegge
    const d = wm.shards;
    d.pos.forEach((p0, i) => {
      const k = range(b, d.start[i], d.start[i] + 0.55);
      if (k <= 0 || k >= 1) { tmp.m.makeScale(0, 0, 0); d.mesh.setMatrixAt(i, tmp.m); return; }
      const v = d.vel[i], sp = d.spin[i];
      tmp.p.set(p0.x + v.x * k, p0.y + v.y * k - 24 * k * k, p0.z + v.z * k);
      tmp.e.set(sp.x * k, sp.y * k, sp.z * k);
      tmp.q.setFromEuler(tmp.e);
      tmp.s.copy(d.size[i]).multiplyScalar(smooth(range(k, 0, 0.08)) * (1 - smooth(range(k, 0.7, 1))));
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      d.mesh.setMatrixAt(i, tmp.m);
    });
    d.mesh.instanceMatrix.needsUpdate = true;
    // scintille
    const sp = wm.sparks, pos = sp.points.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.start.length; i++) {
      const k = range(b, sp.start[i], sp.start[i] + 0.4);
      pos.setXYZ(i, sp.base[i * 3] + sp.vel[i * 3] * k, sp.base[i * 3 + 1] + sp.vel[i * 3 + 1] * k - 10 * k * k, sp.base[i * 3 + 2] + sp.vel[i * 3 + 2] * k);
    }
    pos.needsUpdate = true;
    sp.mat.opacity = b > 0 && b < 1 ? Math.sin(Math.PI * Math.min(1, b * 1.4)) : 0;
    wm.glow.intensity = 80 * smooth(range(b, 0.05, 0.6));
    return true;
  };

  /* ---- quaderno: la copertina si apre e i fogli girano seguendo lo scroll ---- */
  const leaves = W.notebook.leaves;
  const LIFT = 0.06;
  let nbPage = -1, nbLast = '';
  /** true se i fogli si sono mossi: va ridisegnato anche con la camera ferma */
  let nbMoved = false;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const notebookAt = (p: number, close: number, now = 0, active = false) => {
    // p: avanzamento nella scena; close: 0 → 1 mentre si richiude uscendo
    const flipped: number[] = leaves.map((_, j) => {
      const [a, b] = j === 0 ? NB_OPEN : j < leaves.length - 1 ? flipRange(j) : [2, 3];
      return smooth(range(p, a, b));
    });
    // invito a girare: a quaderno aperto e fermo su una pagina, ogni tanto l'angolo del foglio di destra si solleva
    let hint = -1, curl = 0;
    if (active && !reducedMotion.matches && flipped[0] * (1 - close) > 0.98 && flipped.every((f) => f < 0.01 || f > 0.99)) {
      hint = flipped.findIndex((f) => f < 0.01);
      if (hint === leaves.length - 1) hint = -1; // l'ultimo foglio non si gira
      const ph = (now / 1000) % 4.6;
      curl = ph < 1.6 ? 1.7 * Math.sin((Math.PI * ph) / 1.6) ** 2 : 0;
    }
    leaves.forEach((l, j) => {
      const f = flipped[j] * (1 - close);
      // a destra la copertina sta in cima; a sinistra in fondo: l'ordine della pila si inverte a metà giro
      const order = f > 0.5 ? j : leaves.length - 1 - j;
      l.group.position.y = W.notebook.hinge.y + order * LIFT;
      bendLeaf(l, f * (Math.PI + 0.05 - j * 0.003), j === hint ? curl : 0);
    });
    const open = flipped[0] * (1 - close);
    const sig = flipped.map((f) => (f * (1 - close)).toFixed(4)).join(',') + (hint >= 0 ? `c${curl.toFixed(3)}` : '');
    nbMoved = sig !== nbLast; nbLast = sig;
    const page = pageAt(p);
    if (page !== nbPage) {
      nbPage = page;
      window.dispatchEvent(new CustomEvent('desk:nbpage', { detail: page }));
    }
    return open;
  };

  /* ---- monitor: si accende, la sequenza al prompt, la barra segue la lettura del CV, poi i complici digitali ---- */
  const cvState = (y: number, now: number): MonitorState => {
    const m = stage.byId.cv?.marks;
    if (!m) return MONITOR_OFF;
    const power = range(y, m.on0, m.on1);
    const type = range(y, m.type0, m.type1);
    const out = range(y, m.type1, m.out1);
    // la barra cresce mentre si legge il CV e arriva al 100 % quando il testo ha lasciato libera l'inquadratura
    const bar = range(y, m.out1, m.free);
    // a 100 % subito i complici digitali con la prima categoria; le altre dopo, una per tratto
    const reveal = range(y, m.found, m.found + stage.vh * 0.04);
    const tool = y < m.tools0 ? 0 : Math.min(TOOLS.length - 0.001, TOOLS.length * range(y, m.tools0, m.tools1));
    // cursore a blocco: lampeggia solo a schermo acceso (e fermo con il movimento ridotto)
    const blink = power < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : Math.floor(now / 530) % 2 ? 0 : 1;
    return { power, type, out, bar, reveal, tool, blink };
  };
  let lastMon = '';
  const monitorAt = (st: MonitorState) => {
    const q = (v: number) => Math.round(v * 200);
    const key = [st.power, st.type, st.out, st.bar, st.reveal, st.tool, st.blink].map(q).join(',') + (stage.flow ? 'c' : '');
    if (key === lastMon) return false;
    lastMon = key;
    W.monitor.painter.compact = stage.flow;
    W.monitor.painter.draw(st);
    W.monitor.screenTex.needsUpdate = true;
    // accensione: un lampo verde morbido; acceso, lo schermo tinge appena di verde tastiera e piano
    W.monitor.glow.intensity = 130 * Math.sin(Math.PI * st.power) + (st.power > 0 ? 40 : 0);
    W.monitor.led.emissiveIntensity = st.power > 0 ? 1.6 : 0;
    // didascalia della categoria sotto il monitor (HTML), solo con i programmi sullo schermo
    const cap = capEl();
    if (cap) {
      const on = st.reveal > 0.6;
      const g = Math.floor(st.tool);
      if (cap.dataset.g !== String(g)) { cap.dataset.g = String(g); window.dispatchEvent(new CustomEvent('desk:tool', { detail: g })); }
      cap.classList.toggle('is-on', on);
    }
    return true;
  };
  const capEl = live('.cvcap');
  /* didascalia sotto il monitor: si appoggia al bordo inferiore del monitor sullo schermo */
  const mBottom = [new THREE.Vector3(-21, 3, 12), new THREE.Vector3(21, 3, 12)];
  const mLeft = [new THREE.Vector3(-21, 34, 12), new THREE.Vector3(-21, 8, 12)];
  const placeCap = (visible: boolean) => {
    const el = capEl();
    if (!el) return;
    if (!visible) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; return; }
    const proj = (c: THREE.Vector3) => { pt.copy(c).applyMatrix4(W.monitor.group.matrixWorld).project(camera); return [(pt.x + 1) / 2 * vw, (1 - pt.y) / 2 * vh]; };
    el.style.visibility = 'visible';
    // desktop con spazio a sinistra del monitor: la didascalia sta accanto, mai sopra lo schermo
    const [l0, l1] = mLeft.map(proj);
    const side = !stage.flow && Math.min(l0[0], l1[0]) - 32 >= 240;
    el.toggleAttribute('data-side', side);
    if (side) {
      el.style.setProperty('--rx', `${Math.round(vw - Math.min(l0[0], l1[0]) + 28)}px`);
      el.style.setProperty('--cy', `${Math.round((l0[1] + l1[1]) / 2)}px`);
      return;
    }
    const b = mBottom.map(proj);
    el.style.setProperty('--cx', `${Math.round((b[0][0] + b[1][0]) / 2)}px`);
    el.style.setProperty('--cy', `${Math.round(Math.min(vh - 120, Math.max(b[0][1], b[1][1]) + 10))}px`);
  };

  /* ---- cassetta, lettore e televisore ---- */
  const slot = W.vcr.slot;
  const hover = slot.clone().add(new THREE.Vector3(0, 9, 26));
  const mouth = slot.clone().add(new THREE.Vector3(0, 0, 9));
  const inside = slot.clone().add(new THREE.Vector3(0, 0, -9));
  let lastV = -1, displayOn = false;
  const TV_CUT: [number, number] = [0.86, 0.91];
  const videoAt = (v: number, now: number) => {
    const c = W.cassette, r = W.cassetteRest;
    if (v !== lastV) {
      lastV = v;
      const a = smooth(range(v, 0, 0.2)), b = smooth(range(v, 0.2, 0.32)), s = smooth(range(v, 0.32, 0.46));
      if (v < 0.2) {
        c.position.lerpVectors(r.pos, hover, a);
        c.position.y += Math.sin(a * Math.PI) * 6;
        c.rotation.set(-0.5 * Math.sin(a * Math.PI), r.rot.y * (1 - a), 0);
      } else if (v < 0.32) {
        c.position.lerpVectors(hover, mouth, b);
        c.rotation.set(0, 0, 0);
      } else {
        c.position.lerpVectors(mouth, inside, s);
        c.rotation.set(0, 0, 0);
      }
      c.visible = s < 0.999;
      W.vcr.flap.rotation.x = -1.25 * (range(v, 0.27, 0.34) - range(v, 0.46, 0.52));
      const led = v > 0.47;
      if (led !== ledOn) {
        ledOn = led;
        W.vcr.led.emissiveIntensity = led ? 2.4 : 0;
      }
      if (led !== displayOn) {
        displayOn = led;
        const m = W.vcr.display;
        m.map?.dispose();
        m.map = new THREE.CanvasTexture(vcrDisplay(led ? '▶ PLAY 00:00' : 'STANDBY', led));
        m.map.colorSpace = THREE.SRGBColorSpace;
        m.needsUpdate = true;
      }
    }
    // acceso (0.5 → 0.62), poi il video; andando avanti il segnale cade (TV_CUT): disturbo forte,
    // poi il cartello "La trasmissione sarà ripresa il più presto possibile", che resta
    const on = range(v, 0.5, 0.62);
    const cut = v >= TV_CUT[0], card = v >= TV_CUT[1];
    // all'accensione un disturbo VHS brevissimo, poi un filo di grana
    const stat = on <= 0 ? 0 : on < 1 ? 0.7 : card ? 0.1 : cut ? 0.95 : 0.04 + 0.45 * (1 - range(v, 0.62, 0.67));
    const el = tvEl();
    const playing = !cut && !!el?.classList.contains('is-playing');
    W.tv.painter.draw(on, stat, playing, (now - t0) / 1000, card);
    W.tv.screenTex.needsUpdate = true;
    W.tv.glow.intensity = playing ? 16 : card ? 12 : on * 30;
    W.tv.led.emissiveIntensity = on > 0 ? 1.6 : 0;
    const power = on > 0.95 && !cut;
    // (la TV della scena si può rimontare, per esempio ruotando lo schermo: lo stato resta anche nella pagina)
    if (el && el.classList.contains('is-on') !== power) el.classList.toggle('is-on', power);
    if (power !== tvOn) {
      tvOn = power;
      document.documentElement.dataset.tv = power ? 'on' : '';
      window.dispatchEvent(new CustomEvent('desk:tv', { detail: power }));
    }
    return on > 0 && on < 1 || stat > 0.01 && !playing; // il disturbo anima
  };

  /* ---- rettangolo dello schermo TV sulla pagina: il player HTML ci si appoggia sopra ---- */
  const corners = [new THREE.Vector3(-18, 13.5, 0.6), new THREE.Vector3(18, -13.5, 0.6)];
  const pt = new THREE.Vector3();
  /** limit: sul telefono, dove comincia il pannello di lettura (lo schermo non deve finirci sotto) */
  const placeTvScreen = (visible: boolean, limit = Infinity) => {
    const el = tvEl();
    if (!el) return;
    if (!visible) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; return; }
    const xs: number[] = [], ys2: number[] = [];
    for (const c of corners) {
      pt.copy(c).applyMatrix4(W.tv.screen.matrixWorld).project(camera);
      xs.push((pt.x + 1) / 2 * vw); ys2.push((1 - pt.y) / 2 * vh);
    }
    if (Math.max(...ys2) > limit) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; return; }
    el.style.visibility = 'visible';
    el.style.left = `${Math.min(...xs)}px`; el.style.top = `${Math.min(...ys2)}px`;
    el.style.width = `${Math.abs(xs[1] - xs[0])}px`; el.style.height = `${Math.abs(ys2[1] - ys2[0])}px`;
  };

  /*
   * ---- Darioflix: la TV si accende arrivando (riga che si apre, disturbo), poi lo schermo HTML copre il vetro ----
   * Il videoregistratore resta in standby. Andando via la riga si richiude e la TV si spegne.
   */
  let dfLast = '';
  const dfTv = (w: Where, s: DfState, idf: number, now: number) => {
    let on = 1, stat = 0, dark = false;
    if (w.a !== w.b) {
      if (w.b === idf) { on = range(w.t, 0.72, 0.95); stat = 0.75; }
      else { on = 1 - range(w.t, 0.04, 0.4); stat = 0.25; }
    } else if (s.phase === 'pre') stat = 0.75;
    else if (s.phase === 'intro') { stat = 0.03 + 0.72 * (1 - range(s.k, 0, 0.3)); dark = s.k > 0.36; }
    else dark = true;
    // schermo coperto dall'HTML: nero e fermo (si disegna una volta)
    const key = dark ? 'dark' : on <= 0 ? 'off' : '';
    if (key && key === dfLast) return false;
    dfLast = key;
    W.tv.painter.draw(on, stat, dark, (now - t0) / 1000, false, true);
    W.tv.screenTex.needsUpdate = true;
    W.tv.glow.intensity = on * (dark ? 10 : 22);
    W.tv.led.emissiveIntensity = on > 0 ? 1.6 : 0;
    dirty = true;
    return !key;
  };
  const dfEl = live('.dfscreen');
  const placeDf = (visible: boolean) => {
    const el = dfEl();
    if (!el) return;
    if (!visible) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; return; }
    const xs: number[] = [], ys2: number[] = [];
    for (const c of corners) {
      pt.copy(c).applyMatrix4(W.tv.screen.matrixWorld).project(camera);
      xs.push((pt.x + 1) / 2 * vw); ys2.push((1 - pt.y) / 2 * vh);
    }
    el.style.visibility = 'visible';
    el.style.left = `${Math.round(Math.min(...xs))}px`; el.style.top = `${Math.round(Math.min(...ys2))}px`;
    el.style.width = `${Math.round(Math.abs(xs[1] - xs[0]))}px`; el.style.height = `${Math.round(Math.abs(ys2[1] - ys2[0]))}px`;
  };

  /* ---- bacheca: il faretto si accende arrivando al finale ---- */
  let lastBoard = -1;
  const boardAt = (on: number) => {
    if (Math.abs(on - lastBoard) < 1e-4) return false;
    lastBoard = on;
    W.board.spot.intensity = 900 * smooth(on);
    return true;
  };
  /* ---- zone cliccabili della bacheca: il livello HTML si appoggia sul rettangolo della bacheca ---- */
  const hitEl = live('.boardhit');
  const bc = [new THREE.Vector3(-W.board.size[0] / 2, W.board.size[1] / 2, 0), new THREE.Vector3(W.board.size[0] / 2, -W.board.size[1] / 2, 0)];
  const placeBoard = (visible: boolean) => {
    const el = hitEl();
    if (!el) return;
    if (!visible) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; return; }
    const xs: number[] = [], ys2: number[] = [];
    for (const c of bc) {
      pt.copy(c).applyMatrix4(W.board.surface.matrixWorld).project(camera);
      xs.push((pt.x + 1) / 2 * vw); ys2.push((1 - pt.y) / 2 * vh);
    }
    el.style.visibility = 'visible';
    el.style.left = `${Math.min(...xs)}px`; el.style.top = `${Math.min(...ys2)}px`;
    el.style.width = `${Math.abs(xs[1] - xs[0])}px`; el.style.height = `${Math.abs(ys2[1] - ys2[0])}px`;
  };

  /* ---- fascicolo (Chi sono, desktop): la zona cliccabile che lo ingrandisce ---- */
  const dosEl = live('.dossierhit');
  const dosC = [[-23, 0.3, -15.7], [23, 0.3, -15.7], [-23, 0.3, 15.7], [23, 0.3, 15.7]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const placeDossier = (visible: boolean) => {
    const el = dosEl();
    if (!el) return;
    if (!visible) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; return; }
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
    for (const c of dosC) {
      pt.copy(c).applyMatrix4(W.folder.matrixWorld).project(camera);
      const x = (pt.x + 1) / 2 * vw, y = (1 - pt.y) / 2 * vh;
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
    }
    t = Math.max(HEAD, t); b = Math.min(vh, b); l = Math.max(0, l); r = Math.min(vw, r);
    el.style.visibility = b - t > 40 && r - l > 40 ? 'visible' : 'hidden';
    el.style.left = `${Math.round(l)}px`; el.style.top = `${Math.round(t)}px`;
    el.style.width = `${Math.round(r - l)}px`; el.style.height = `${Math.round(b - t)}px`;
  };

  /* ---- quaderno aperto sullo schermo (desktop): la zona cliccabile che apre il lettore ---- */
  const nbEl = live('.nbhit');
  const nbC = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const placeNb = (visible: boolean, open: number) => {
    const el = nbEl();
    if (!el) return;
    if (!visible) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; return; }
    // la doppia pagina: dalla spirale a destra il foglio fermo, a sinistra quelli girati (quanto è aperta la copertina)
    const h = W.notebook.hinge, x0 = h.x - LEAF.w * open, x1 = h.x + LEAF.w;
    nbC[0].set(x0, h.y, -LEAF.d / 2); nbC[1].set(x1, h.y, -LEAF.d / 2); nbC[2].set(x0, h.y, LEAF.d / 2); nbC[3].set(x1, h.y, LEAF.d / 2);
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
    for (const c of nbC) {
      pt.copy(c).applyMatrix4(W.notebook.group.matrixWorld).project(camera);
      const x = (pt.x + 1) / 2 * vw, y = (1 - pt.y) / 2 * vh;
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
    }
    el.style.visibility = 'visible';
    el.style.left = `${Math.round(l)}px`; el.style.top = `${Math.round(Math.max(HEAD, t))}px`;
    el.style.width = `${Math.round(r - l)}px`; el.style.height = `${Math.round(b - Math.max(HEAD, t))}px`;
  };

  /* ---- percorso nella galleria del muro (si ricalcola se cambia lo schermo) ---- */
  let tunnel: THREE.CatmullRomCurve3 | null = null, tunnelKey = '';

  /* ---- ciclo ---- */
  const last = { x: NaN, y: NaN, z: NaN, lx: NaN, sx: NaN, sy: NaN };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const target = scrollY;
    // telefono, Darioflix: un solo stato della camera per ogni posizione della sezione. Arrivando con un salto
    // (indice, link diretto, comandi) l'inquadratura si applica subito, senza ripercorrere la stanza
    const sdf = stage.flow ? stage.byId.darioflix : undefined;
    if (sdf && Math.abs(target - lastTarget) > vh * 0.9 && target >= sdf.start && target <= sdf.end) ys = target;
    lastTarget = target;
    ys += (target - ys) * 0.16;
    if (Math.abs(target - ys) < 0.4) ys = target;

    const w = locate(ys);
    const flow = stage.flow;
    const ids = stage.segs.map((s) => s.id);
    // telefono: altezza della fascia visiva (px dall'alto); dall'apertura a tutto schermo si restringe uscendo dal muro
    let R = vh;
    if (flow) {
      const bA = bandOf(ids[w.a], vw, vh), bB = bandOf(ids[w.b], vw, vh);
      R = Math.round(w.a === w.b ? bA : bA + (bB - bA) * (w.a === 0 ? smooth(range(w.t, 0.55, 0.95)) : ease(w.t)));
    }
    if (R !== lastR) {
      lastR = R; dirty = true;
      if (flow) {
        camera.fov = fovFor(R); camera.aspect = vw / R; camera.updateProjectionMatrix();
        document.documentElement.style.setProperty('--band', `${R}px`);
      }
    }
    const idf = ids.indexOf('darioflix');
    // Darioflix: si arriva sul catalogo (TV al centro), si riparte dall'ultimo progetto (TV a sinistra)
    dfMix = flow ? 0 : w.a === idf && w.b === idf ? dfMixAt(ys) : w.a === idf ? 1 : 0;
    const A = shotOf(w.a);
    const iv = ids.indexOf('video'), iq = ids.indexOf('quaderno'), ic = ids.indexOf('cv');
    if (w.a === 0 && w.b === 1) {
      // dalla parete: muro e custodia sono già esplosi; la camera percorre la galleria dritta,
      // esce nella stanza e scende sul fascicolo, su un'unica curva senza fermarsi
      const B = shotOf(1);
      const t = ease(range(w.t, 0.04, 1));
      const zIn = W.wall.center.z - W.wall.depth;
      if (!tunnel || tunnelKey !== `${vw}x${vh}`) {
        tunnelKey = `${vw}x${vh}`;
        tunnel = new THREE.CatmullRomCurve3([
          A.pos.clone(),
          new THREE.Vector3(A.pos.x, A.pos.y, W.wall.center.z + 6),
          new THREE.Vector3(A.pos.x, A.pos.y, zIn - 40),
          new THREE.Vector3(B.pos.x * 0.5, (A.pos.y + B.pos.y) / 2 + 10, (zIn - 40 + B.pos.z) / 2),
          B.pos.clone(),
        ], false, 'centripetal');
      }
      cam.pos.copy(tunnel.getPointAt(t));
      const k = smooth(range(t, 0.42, 1));
      cam.look.lerpVectors(A.look, B.look, k);
      cam.sx = A.sx + (B.sx - A.sx) * k; cam.sy = A.sy + (B.sy - A.sy) * k;
    } else if (w.a === w.b) {
      // carrello lento dentro la scena
      // sul telefono il carrello è minimo: l'oggetto deve restare intero nella fascia
      // (il quaderno sul telefono resta fermo: la doppia pagina è già inquadrata al margine)
      const k = w.a === 0 || stage.segs[w.a]?.id === 'quaderno' || w.a === idf ? 1 : 1 - (flow ? 0.02 : 0.06) * w.p;
      cam.pos.copy(A.pos).sub(A.look).multiplyScalar(k).add(A.look);
      cam.look.copy(A.look); cam.sx = A.sx; cam.sy = A.sy;
      const sid = stage.segs[w.a]?.id;
      if (sid === 'cv') {
        // dopo la lettura il PC si centra (desktop) o si avvicina (telefono) per i programmi
        const m = stage.byId.cv.marks!;
        const c = smooth(range(ys, m.free - (m.free - m.read1) * 0.4, m.found));
        if (c > 0) {
          if (flow) cam.pos.sub(A.look).multiplyScalar(1 - 0.05 * c).add(A.look);
          else {
            const C = pcClose();
            cam.pos.lerp(C.pos, c); cam.look.lerp(C.look, c);
            cam.sx += (C.sx - cam.sx) * c; cam.sy += (C.sy - cam.sy) * c;
          }
        }
      }
      if (sid === 'video' && tvZoom.v > 0) {
        const C = tvClose(R), z = tvZoom.v;
        cam.pos.lerp(C.pos, z); cam.look.lerp(C.look, z);
        cam.sx += (C.sx - cam.sx) * z; cam.sy += (C.sy - cam.sy) * z;
      }
      if (!flow && sid === 'contatti') {
        // finale: dalla vista larga la camera si avvicina alla bacheca
        const C = shotOf(w.a, 'contattiClose'), c = smooth(range(w.p, 0.08, 0.85));
        cam.pos.lerpVectors(A.pos, C.pos, c); cam.look.lerpVectors(A.look, C.look, c);
        cam.sx = A.sx + (C.sx - A.sx) * c; cam.sy = A.sy + (C.sy - A.sy) * c;
      }
    } else {
      const B = shotOf(w.b);
      // telefono, verso la TV: prima la camera, poi la cassetta entra nel lettore
      // (verso il PC la camera arriva a metà strada: poi il monitor si accende e la sequenza si legge da ferma)
      const bid = stage.segs[w.b]?.id;
      const t = ease(flow && bid === 'video' ? range(w.t, 0, 0.46) : flow && bid === 'cv' ? range(w.t, 0, 0.6) : w.t);
      // (si parte da dove il carrello lento ha lasciato la camera; Darioflix non ha carrello: la TV resta ferma
      // fino al bordo della scena, senza lo scatto del 6 % uscendo o rientrando)
      const from = w.a === idf ? A.pos.clone() : A.pos.clone().sub(A.look).multiplyScalar(0.94).add(A.look);
      cam.pos.lerpVectors(from, B.pos, t);
      cam.pos.y += Math.sin(t * Math.PI) * 26;
      cam.look.lerpVectors(A.look, B.look, t);
      cam.sx = A.sx + (B.sx - A.sx) * t; cam.sy = A.sy + (B.sy - A.sy) * t;
    }
    // parete: tremore e scoppio nel tratto della prima scena
    const p0 = w.a === 0 && w.b === 0 ? w.p : w.a === 0 ? 1 : 1;
    const shake = w.a === 0 && w.b === 0 ? Math.sin(Math.PI * range(p0, SHAKE[0], SHAKE[1])) : 0;
    const burst = range(p0, BURST[0], BURST[1]);
    // un filo di parallasse col mouse, e la scossa della parete
    // (sul quaderno quasi niente: la doppia pagina resta intera nello spazio tra titolo e comandi)
    const par = w.a === iq && w.b === iq ? 0.25 : 1;
    pointer.sx += (pointer.x * par - pointer.sx) * 0.05; pointer.sy += (pointer.y * par - pointer.sy) * 0.05;
    const tt = now / 1000, jolt = shake * 0.35 + (burst > 0 && burst < 0.3 ? (1 - burst / 0.3) * 0.9 : 0);
    camera.position.set(
      cam.pos.x + pointer.sx * 2.2 + Math.sin(tt * 53) * jolt,
      cam.pos.y - pointer.sy * 1.4 + Math.cos(tt * 47) * jolt,
      cam.pos.z,
    );
    camera.lookAt(cam.look);
    // nebbia: dal muro, lontano, la stanza resta leggibile attraverso il buco
    const fog = W.scene.fog as THREE.Fog;
    fog.near = 190 + Math.max(0, camera.position.z - 130); fog.far = fog.near + 330;
    // l'inquadratura vale per la fascia in alto (alta R); sotto, la stanza continua dietro al testo
    camera.setViewOffset(vw, R, -cam.sx * vw, cam.sy * R, vw, vh);

    // parete: c'è solo finché la camera non l'ha attraversata
    const wallOn = w.a === 0;
    W.wall.mesh.visible = W.wall.shards.mesh.visible = W.wall.sparks.points.visible = wallOn;
    const wallMoved = wallOn && wallAt(burst, shake, now);

    // quaderno: si apre nella sua scena, si richiude uscendo
    const sq = stage.segs[iq];
    let pq = clamp01((ys - sq.start) / Math.max(1, sq.end - sq.start));
    const close = w.a === iq && w.b > iq ? smooth(range(w.t, 0, 0.4)) : w.a > iq ? 1 : 0;
    if (flow) {
      // telefono: la copertina si apre mentre la camera arriva; le pagine le girano i pulsanti
      pq = w.a === iq || w.a > iq ? nb.v : w.b === iq ? NB_OPEN[0] + (nb.v - NB_OPEN[0]) * smooth(range(w.t, 0.45, 1)) : 0;
    }
    const open = notebookAt(pq, close, now, w.a === iq && w.b === iq);
    placeNb(!flow && w.a === iq && w.b === iq && open > 0.6, open);
    if (!flow && (w.a === iq || w.b === iq) && vw / vh >= 1.05 && open > 0) {
      // aperto, il centro si sposta sulla spirale: la doppia pagina intera resta inquadrata (anche mentre si richiude)
      const k = -10.6 * open;
      cam.pos.addScaledVector(nbAxis, k); cam.look.addScaledVector(nbAxis, k);
      camera.position.addScaledVector(nbAxis, k);
      camera.lookAt(cam.look);
    }

    // monitor: lo stato segue la posizione di scroll (accensione, lettura, rivelazione, programmi)
    const nearCv = w.a >= ic - 1 && w.b <= ic + 1;
    const monitorChanged = nearCv && monitorAt(cvState(ys, now));
    placeCap(w.a === ic && w.b === ic);

    // video: avanzamento nel tratto della scena (0 prima, 1 dopo)
    const sv = stage.segs[iv];
    // telefono: mentre la camera arriva la cassetta entra nel lettore e la TV si accende; il testo non resta ad aspettare
    const v = !flow ? clamp01((ys - sv.start) / Math.max(1, sv.end - sv.start))
      : w.a === iv && w.b === iv ? 0.72 + 0.12 * w.p : w.b === iv && w.a !== w.b ? 0.72 * range(w.t, 0.46, 0.85)
        : w.a === iv ? 0.84 + 0.16 * range(w.t, 0, 0.7) : w.a > iv ? 1 : 0;
    const near = w.a >= iv - 1 && w.b <= iv + 1;
    const animating = near && videoAt(v, now);
    // Darioflix: TV e schermo HTML (prima di arrivarci la TV è spenta)
    const nearDf = w.a <= idf && w.b >= idf;
    const dfAnim = nearDf && dfTv(w, dfAt(ys), idf, now);
    if (!nearDf && w.b < idf && dfLast !== 'off0') {
      dfLast = 'off0';
      W.tv.painter.draw(0, 0, false, 0); W.tv.screenTex.needsUpdate = true; W.tv.glow.intensity = 0; W.tv.led.emissiveIntensity = 0;
      dirty = true;
    }
    placeDf(w.a === idf && w.b === idf);
    // lo schermo della TV (comando e player) c'è quando la TV è l'oggetto della scena: il testo non la copre
    placeTvScreen(w.a === iv && w.b === iv);

    // bacheca: il faretto nel passaggio verso il finale e nel finale
    const ik = ids.indexOf('contatti');
    // l'illustrazione della bacheca, se non è ancora arrivata: dal CV in poi serve
    if (!boardAsked && w.b >= ik - 1) { boardAsked = true; void W.board.load(); }
    // custodie: fuori dalla pila solo nella scena dei progetti (escono a camera arrivata, rientrano prima di partire)
    const ipj = ids.indexOf('progetti');
    const dvdShow = w.a === ipj && w.b === ipj ? 1 : w.b === ipj ? smooth(range(w.t, 0.55, 1)) : w.a === ipj ? 1 - smooth(range(w.t, 0, 0.45)) : 0;
    const dvdMoved = poseDvds(dvdShow);
    const boardMoved = boardAt(w.a === ik ? 1 : w.b === ik && w.a !== w.b ? range(w.t, 0.3, 1) : 0);

    const moved = Math.abs(camera.position.x - last.x) + Math.abs(camera.position.y - last.y) + Math.abs(camera.position.z - last.z)
      + Math.abs(cam.look.x - last.lx) + Math.abs(cam.sx - last.sx) * 100 + Math.abs(cam.sy - last.sy) * 100;
    if (moved > 1e-3 || dirty || nbMoved || animating || dfAnim || monitorChanged || gsap.isTweening(tvZoom) || wallMoved || boardMoved || jolt > 0 || dvdMoved) {
      Object.assign(last, { x: camera.position.x, y: camera.position.y, z: camera.position.z, lx: cam.look.x, sx: cam.sx, sy: cam.sy });
      dirty = false;
      renderer.render(W.scene, camera);
    }
    // telefono: la bacheca si apre dalla sua finestra; le zone cliccabili restano al desktop
    placeBoard(!flow && w.a === ik);
    const ipf = ids.indexOf('profilo');
    placeDossier(!flow && w.a === ipf && w.b === ipf);
  };

  resize();
  addEventListener('resize', resize);
  // rotazione: durante il cambio l'evento può arrivare con misure intermedie; si rimisura quando la tela cambia davvero
  const ro = new ResizeObserver(() => { if (canvas.clientWidth !== vw || canvas.clientHeight !== vh) resize(); });
  ro.observe(canvas);
  // i caratteri caricati cambiano l'altezza del titolo: si rimisura lo spazio del quaderno
  void document.fonts?.ready.then(() => { nbKey = ''; dirty = true; });
  void W.woodReady.then(() => { dirty = true; });
  let boardAsked = false;
  void W.board.ready.then(() => { dirty = true; });
  addEventListener('pointermove', onPointer, { passive: true });
  addEventListener('desk:dvd', onDvd);
  addEventListener('desk:nbgo', onNbGo);
  addEventListener('desk:tvzoom', onTvZoom);
  raf = requestAnimationFrame(frame);
  // il primo fotogramma è pronto: il canvas compare
  requestAnimationFrame(() => canvas.classList.add('is-ready'));

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('resize', resize);
    ro.disconnect();
    removeEventListener('pointermove', onPointer);
    removeEventListener('desk:dvd', onDvd);
    removeEventListener('desk:nbgo', onNbGo);
    removeEventListener('desk:tvzoom', onTvZoom);
    // memoria della GPU: geometrie, materiali e texture della scena, poi il renderer (ombre comprese)
    W.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) as THREE.Material[];
      mats.forEach((mat) => {
        Object.values(mat).forEach((v) => { if ((v as THREE.Texture | null)?.isTexture) (v as THREE.Texture).dispose(); });
        mat.dispose();
      });
    });
    renderer.dispose();
  };
}
