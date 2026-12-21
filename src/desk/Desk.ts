/*
 * Regia della scrivania. Ogni scena ha un'inquadratura; lo scroll nativo sposta la camera lungo la pellicola:
 *  - nel tratto di una scena la camera resta sull'oggetto (con un lento carrello in avanti)
 *  - nelle transizioni la camera vola da un oggetto all'altro con un arco
 * Le animazioni degli oggetti dipendono solo dalla posizione di scroll: funzionano anche all'indietro.
 * React non viene coinvolto: il ciclo di disegno legge window.scrollY e scrive sul canvas e su pochi stili.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { stage, bandPx, HEAD, GAP } from '../scenes/layout';
import { buildWorld, bendLeaf, type World } from './world';
import { vcrDisplay } from './textures';
import { NB_OPEN, flipRange, pageAt, pageRest } from './nbTimeline';
import { notebook as NOTEBOOK } from '../data/site';
import * as B from './board';
import { HERO_T, heroP } from '../animations/heroTiming';

type V3 = [number, number, number];
/** fit: l'oggetto (larghezza, altezza) deve stare nello schermo: la distanza si calcola dalle proporzioni */
/** frac: quota dello schermo per l'oggetto [larghezza, altezza] in orizzontale, poi in verticale */
interface Shot { pos: V3; look: V3; sx: number; sy?: number; mobileK?: number; fit?: [number, number]; frac?: [number, number, number, number] }

/* inquadrature, nell'ordine delle scene. sx sposta l'oggetto a destra per lasciare spazio al testo */
const SHOTS: Record<string, Shot> = {
  top: { pos: [0, 40, 356], look: [0, 40, 0], sx: 0, mobileK: 1 },
  profilo: { pos: [-32, 74, 94], look: [-36, 0, 30], sx: 0.29 },
  // quaderno: dall'alto, quasi in pianta, per leggere le pagine
  quaderno: { pos: [26, 68, 66], look: [26, 0, 33], sx: 0, sy: -0.09, mobileK: 1.95 },
  video: { pos: [-46, 44, 108], look: [-62, 27, -16], sx: 0.2 },
  progetti: { pos: [58, 58, 100], look: [76, 6, 30], sx: 0.3 },
  // curriculum: davanti al monitor, abbastanza vicino da leggere lo schermo
  cv: { pos: [36, 38, 62], look: [57, 21, -12], sx: 0.2, mobileK: 1.3 },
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
  profilo: { look: [-36, 0.3, 30], dir: [0.06, 1, 0.86], fit: [46, 26] },
  quaderno: { look: [26.1, 1.4, 32], dir: [0, 1, 0.49], fit: [21.4, 26.5] },
  video: { look: [-65.5, 30, -14.6], dir: [0.13, 0.16, 1], fit: [50, 41] },
  progetti: { look: [75, 11, 41], dir: [-0.11, 0.71, 0.69], fit: [14, 19.5] },
  cv: { look: [55.3, 21.5, -13.7], dir: [-0.22, 0.14, 1], fit: [42, 37] },
  contatti: { look: [0, 78, -88], dir: [0, 0.01, 1], fit: [84, 54.6] },
};
/** pagina del quaderno sul telefono: con il solo logo la camera si avvicina al logo, con più lavori resta sulla pagina */
const NB_FLOW = NOTEBOOK.map((it) => (it.shots.length === 1 ? { z: 31.1, w: 14, h: 11.5 } : { z: 32, w: 21.4, h: 26.5 }));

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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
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

  /* ---- quaderno sul telefono: pagina scelta con i pulsanti (lo scroll non sfoglia) ---- */
  const nb = { v: pageRest(0) };
  const nbPageF = () => {
    for (let j = 0; j < NOTEBOOK.length - 1; j++) {
      const a = pageRest(j), b = pageRest(j + 1);
      if (nb.v <= b) return j + clamp01((nb.v - a) / (b - a));
    }
    return NOTEBOOK.length - 1;
  };
  const onNbGo = (e: Event) => {
    gsap.to(nb, { v: pageRest((e as CustomEvent<number>).detail), duration: 0.9, ease: 'power2.inOut', onUpdate: () => { dirty = true; } });
  };

  /* ---- fascia visiva (telefono): campo visivo continuo tra apertura a tutto schermo e fasce più basse ---- */
  const fovFor = (R: number) => 44 + 8 * range(R / vh, 0.6, 1);
  const flowShot = (id: string) => {
    let f = FLOW[id];
    if (id === 'quaderno') {
      const pf = nbPageF(), a = NB_FLOW[Math.floor(pf)], b = NB_FLOW[Math.ceil(pf)], k = pf - Math.floor(pf);
      f = { ...f, look: [f.look[0], f.look[1], a.z + (b.z - a.z) * k], fit: [a.w + (b.w - a.w) * k, a.h + (b.h - a.h) * k] };
    }
    const R = bandPx(id, vw, vh);
    const look = new THREE.Vector3(...f.look), dir = new THREE.Vector3(...f.dir).normalize();
    const tan = Math.tan((fovFor(R) * Math.PI) / 360), aspect = vw / R, usable = (R - HEAD) / R;
    const d = Math.max(f.fit[0] / (0.92 * 2 * tan * aspect), f.fit[1] / (0.86 * 2 * tan * usable));
    // l'oggetto sta al centro della fascia sotto l'intestazione
    return { pos: look.clone().addScaledVector(dir, d), look, sx: 0, sy: -HEAD / (2 * R) };
  };

  /* ---- inquadratura per scena, adattata al telefono ---- */
  const shotOf = (i: number, key?: string) => {
    if (stage.flow && i > 0 && !key && FLOW[stage.segs[i]?.id]) return flowShot(stage.segs[i].id);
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
  let ys = scrollY, dirty = true, raf = 0, t0 = performance.now();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), sx: 0, sy: 0 };
  let tvOn = false, ledOn = false;
  const tvEl = () => document.querySelector<HTMLElement>('.tvscreen');

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (e.clientX / innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / innerHeight - 0.5) * 2;
  };

  /* ---- DVD scelto sullo scaffale: esce dalla pila e si gira verso la camera ---- */
  let selected = document.querySelector('.shelf [role=tab][aria-selected=true]')?.id ?? W.dvds[0].id;
  const placeDvds = (instant = false) => {
    W.dvds.forEach((d, i) => {
      const on = d.id === selected;
      const pos = on ? W.dvdArea.clone().add(new THREE.Vector3(1, 11, 9)) : d.rest.pos;
      const rot = on ? new THREE.Euler(0.78, -0.16, 0.05) : d.rest.rot;
      const dur = instant ? 0 : 0.7;
      gsap.to(d.mesh.position, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease: 'power3.out', delay: on ? 0.05 : 0, onUpdate: () => { dirty = true; } });
      gsap.to(d.mesh.rotation, { x: rot.x, y: rot.y, z: rot.z, duration: dur, ease: 'power3.out', delay: on ? 0.05 : 0 });
      void i;
    });
  };
  const onDvd = (e: Event) => { selected = (e as CustomEvent<string>).detail; placeDvds(); };
  placeDvds(true);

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
  let nbPage = -1;
  const notebookAt = (p: number, close: number) => {
    // p: avanzamento nella scena; close: 0 → 1 mentre si richiude uscendo
    const flipped: number[] = leaves.map((_, j) => {
      const [a, b] = j === 0 ? NB_OPEN : j < leaves.length - 1 ? flipRange(j) : [2, 3];
      return smooth(range(p, a, b));
    });
    leaves.forEach((l, j) => {
      const f = flipped[j] * (1 - close);
      // a destra la copertina sta in cima; a sinistra in fondo: l'ordine della pila si inverte a metà giro
      const order = f > 0.5 ? j : leaves.length - 1 - j;
      l.group.position.y = W.notebook.hinge.y + order * LIFT;
      bendLeaf(l, f * (Math.PI + 0.05 - j * 0.003));
    });
    const open = flipped[0] * (1 - close);
    const page = pageAt(p);
    if (page !== nbPage) {
      nbPage = page;
      window.dispatchEvent(new CustomEvent('desk:nbpage', { detail: page }));
    }
    return open;
  };

  /* ---- monitor: prompt, caricamento, poi le tessere dei programmi ---- */
  let lastMon = -1;
  const monitorAt = (p: number) => {
    const q = Math.round(p * 200) / 200;
    if (q === lastMon) return false;
    lastMon = q;
    W.monitor.painter.draw(q);
    W.monitor.screenTex.needsUpdate = true;
    return true;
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
        m.map = new THREE.CanvasTexture(vcrDisplay(led ? '▶ PLAY 00:00' : '■ STOP 00:00', led));
        m.map.colorSpace = THREE.SRGBColorSpace;
        m.needsUpdate = true;
      }
    }
    // acceso (0.5 → 0.62), poi il video; andando avanti il segnale cade (TV_CUT): disturbo forte,
    // poi il cartello "La trasmissione sarà ripresa il più presto possibile", che resta
    const on = range(v, 0.5, 0.62);
    const cut = v >= TV_CUT[0], card = v >= TV_CUT[1];
    const stat = on <= 0 ? 0 : on < 1 ? 0.9 : card ? 0.1 : cut ? 0.95 : 0.06 + 0.5 * (1 - range(v, 0.62, 0.72));
    const el = tvEl();
    const playing = !cut && !!el?.classList.contains('is-playing');
    W.tv.painter.draw(on, stat, playing, (now - t0) / 1000, card);
    W.tv.screenTex.needsUpdate = true;
    W.tv.glow.intensity = playing ? 6 : card ? 5 : on * 14;
    const power = on > 0.95 && !cut;
    if (power !== tvOn) {
      tvOn = power;
      el?.classList.toggle('is-on', power);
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

  /* ---- bacheca: il faretto si accende arrivando al finale ---- */
  let lastBoard = -1;
  const boardAt = (on: number) => {
    if (Math.abs(on - lastBoard) < 1e-4) return false;
    lastBoard = on;
    W.board.spot.intensity = 900 * smooth(on);
    return true;
  };
  /* ---- zone cliccabili della bacheca: il livello HTML si appoggia sul rettangolo della bacheca ---- */
  const hitEl = () => document.querySelector<HTMLElement>('.boardhit');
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

  /* ---- percorso nella galleria del muro (si ricalcola se cambia lo schermo) ---- */
  let tunnel: THREE.CatmullRomCurve3 | null = null, tunnelKey = '';

  /* ---- ciclo ---- */
  const last = { x: NaN, y: NaN, z: NaN, lx: NaN, sx: NaN, sy: NaN };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const target = scrollY;
    ys += (target - ys) * 0.16;
    if (Math.abs(target - ys) < 0.4) ys = target;

    const w = locate(ys);
    const flow = stage.flow;
    const ids = stage.segs.map((s) => s.id);
    // telefono: altezza della fascia visiva (px dall'alto); dall'apertura a tutto schermo si restringe uscendo dal muro
    let R = vh;
    if (flow) {
      const bA = bandPx(ids[w.a], vw, vh), bB = bandPx(ids[w.b], vw, vh);
      R = Math.round(w.a === w.b ? bA : bA + (bB - bA) * (w.a === 0 ? smooth(range(w.t, 0.55, 0.95)) : ease(w.t)));
    }
    if (R !== lastR) {
      lastR = R; dirty = true;
      if (flow) {
        camera.fov = fovFor(R); camera.aspect = vw / R; camera.updateProjectionMatrix();
        document.documentElement.style.setProperty('--band', `${R}px`);
      }
    }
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
      const k = w.a === 0 ? 1 : 1 - (flow ? 0.02 : 0.06) * w.p;
      cam.pos.copy(A.pos).sub(A.look).multiplyScalar(k).add(A.look);
      cam.look.copy(A.look); cam.sx = A.sx; cam.sy = A.sy;
      if (!flow && stage.segs[w.a]?.id === 'contatti') {
        // finale: dalla vista larga la camera si avvicina alla bacheca
        const C = shotOf(w.a, 'contattiClose'), c = smooth(range(w.p, 0.08, 0.85));
        cam.pos.lerpVectors(A.pos, C.pos, c); cam.look.lerpVectors(A.look, C.look, c);
        cam.sx = A.sx + (C.sx - A.sx) * c; cam.sy = A.sy + (C.sy - A.sy) * c;
      }
    } else {
      const B = shotOf(w.b);
      // dal muro la camera parte quando i pezzi sono già partiti
      const t = ease(w.t);
      const from = A.pos.clone().sub(A.look).multiplyScalar(0.94).add(A.look);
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
    pointer.sx += (pointer.x - pointer.sx) * 0.05; pointer.sy += (pointer.y - pointer.sy) * 0.05;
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
    const open = notebookAt(pq, close);
    if (!flow && w.a === iq && w.b === iq) {
      // aperto, il centro si sposta sulla spirale: la doppia pagina resta inquadrata
      const dx = -10.5 * open;
      cam.pos.x += dx; cam.look.x += dx;
      camera.position.x += dx;
      camera.lookAt(cam.look);
    }

    // monitor
    const sc = stage.segs[ic];
    // telefono: il caricamento avviene mentre la camera arriva, le pagine continuano anche uscendo
    const mp = !flow ? clamp01((ys - sc.start) / Math.max(1, sc.end - sc.start))
      : w.a === ic && w.b === ic ? 0.28 + 0.5 * w.p : w.b === ic && w.a !== w.b ? 0.28 * range(w.t, 0.2, 1)
        : w.a === ic ? 0.78 + 0.22 * w.t : w.a > ic ? 1 : 0;
    const monitorChanged = monitorAt(mp);

    // video: avanzamento nel tratto della scena (0 prima, 1 dopo)
    const sv = stage.segs[iv];
    // telefono: mentre la camera arriva la cassetta entra nel lettore e la TV si accende; il testo non resta ad aspettare
    const v = !flow ? clamp01((ys - sv.start) / Math.max(1, sv.end - sv.start))
      : w.a === iv && w.b === iv ? 0.62 + 0.22 * w.p : w.b === iv && w.a !== w.b ? 0.62 * range(w.t, 0.12, 1)
        : w.a === iv ? 0.84 + 0.16 * range(w.t, 0, 0.7) : w.a > iv ? 1 : 0;
    const near = w.a >= iv - 1 && w.b <= iv + 1;
    const animating = near && videoAt(v, now);
    // telefono: il tasto Play sulla TV c'è finché il pannello di lettura non sale a coprire lo schermo
    placeTvScreen(w.a === iv && w.b === iv, flow ? R + GAP - (ys - sv.start) : Infinity);

    // bacheca: il faretto nel passaggio verso il finale e nel finale
    const ik = ids.indexOf('contatti');
    const boardMoved = boardAt(w.a === ik ? 1 : w.b === ik && w.a !== w.b ? range(w.t, 0.3, 1) : 0);

    const moved = Math.abs(camera.position.x - last.x) + Math.abs(camera.position.y - last.y) + Math.abs(camera.position.z - last.z)
      + Math.abs(cam.look.x - last.lx) + Math.abs(cam.sx - last.sx) * 100 + Math.abs(cam.sy - last.sy) * 100;
    if (moved > 1e-3 || dirty || animating || monitorChanged || wallMoved || boardMoved || jolt > 0 || gsap.isTweening(W.dvds.map((d) => d.mesh.position))) {
      Object.assign(last, { x: camera.position.x, y: camera.position.y, z: camera.position.z, lx: cam.look.x, sx: cam.sx, sy: cam.sy });
      dirty = false;
      renderer.render(W.scene, camera);
    }
    // telefono: la bacheca si apre dalla sua finestra; le zone cliccabili restano al desktop
    placeBoard(!flow && w.a === ik);
    const band = flow && w.a === w.b ? ids[w.a] : '';
    if (document.documentElement.dataset.band !== band) document.documentElement.dataset.band = band;
  };

  resize();
  addEventListener('resize', resize);
  addEventListener('pointermove', onPointer, { passive: true });
  addEventListener('desk:dvd', onDvd);
  addEventListener('desk:nbgo', onNbGo);
  raf = requestAnimationFrame(frame);
  // il primo fotogramma è pronto: il canvas compare
  requestAnimationFrame(() => canvas.classList.add('is-ready'));

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('resize', resize);
    removeEventListener('pointermove', onPointer);
    removeEventListener('desk:dvd', onDvd);
    removeEventListener('desk:nbgo', onNbGo);
    renderer.dispose();
  };
}
