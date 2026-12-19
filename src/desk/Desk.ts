/*
 * Regia della scrivania. Ogni scena ha un'inquadratura; lo scroll nativo sposta la camera lungo la pellicola:
 *  - nel tratto di una scena la camera resta sull'oggetto (con un lento carrello in avanti)
 *  - nelle transizioni la camera vola da un oggetto all'altro con un arco
 * Le animazioni degli oggetti dipendono solo dalla posizione di scroll: funzionano anche all'indietro.
 * React non viene coinvolto: il ciclo di disegno legge window.scrollY e scrive sul canvas e su pochi stili.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { stage } from '../scenes/layout';
import { buildWorld, type World } from './world';
import { vcrDisplay } from './textures';

type V3 = [number, number, number];
interface Shot { pos: V3; look: V3; sx: number; sy?: number; mobileK?: number }

/* inquadrature, nell'ordine delle scene. sx sposta l'oggetto a destra per lasciare spazio al testo */
const SHOTS: Record<string, Shot> = {
  top: { pos: [0, 40, 233], look: [0, 40, 0], sx: 0, mobileK: 1 },
  profilo: { pos: [-10, 74, 84], look: [-14, 0, 22], sx: 0.29 },
  quaderno: { pos: [26, 64, 66], look: [28, 0, 27], sx: 0, mobileK: 1.15 },
  video: { pos: [-36, 42, 108], look: [-50, 27, -8], sx: 0.27 },
  progetti: { pos: [66, 58, 92], look: [82, 6, 24], sx: 0.3 },
  cv: { pos: [36, 44, 92], look: [50, 15, -4], sx: 0.3 },
  contatti: { pos: [10, 150, 200], look: [10, -6, -6], sx: 0.24, mobileK: 1.25 },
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
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile() ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const W: World = buildWorld(mobile());
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 1200);

  /* ---- dimensioni ---- */
  let vw = 0, vh = 0;
  const resize = () => {
    vw = canvas.clientWidth; vh = canvas.clientHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.fov = vw / vh < 0.8 ? 52 : vw / vh < 1.2 ? 44 : 35;
    camera.updateProjectionMatrix();
    dirty = true;
  };

  /* ---- inquadratura per scena, adattata al telefono ---- */
  const shotOf = (i: number) => {
    const s = SHOTS[stage.segs[i]?.id ?? 'top'] ?? SHOTS.top;
    const pos = new THREE.Vector3(...s.pos), look = new THREE.Vector3(...s.look);
    let sx = s.sx, sy = s.sy ?? 0;
    if (vw / vh < 1.05) {
      // schermo verticale: oggetto in alto e centrato, camera un po' più lontana
      pos.sub(look).multiplyScalar(s.mobileK ?? 1.32).add(look);
      sx = 0; sy = i === 0 ? 0 : 0.2;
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

  /* ---- muro: i pezzi volano via ---- */
  const tmp = { m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), e: new THREE.Euler() };
  let lastWall = -1;
  const wallAt = (e: number) => {
    if (Math.abs(e - lastWall) < 1e-4) return;
    lastWall = e;
    const wm = W.wall;
    wm.mesh.visible = e < 0.999;
    if (!wm.mesh.visible) return;
    const k = e * e;
    wm.base.forEach((b, i) => {
      b.decompose(tmp.p, tmp.q, tmp.s);
      const v = wm.vel[i], sp = wm.spin[i];
      tmp.p.x += v.x * k; tmp.p.y += v.y * k - 70 * k * k; tmp.p.z += v.z * k;
      tmp.e.set(sp.x * k, sp.y * k, sp.z * k);
      tmp.q.setFromEuler(tmp.e);
      tmp.s.multiplyScalar(1 - range(e, 0.7, 1) * 0.6);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      wm.mesh.setMatrixAt(i, tmp.m);
    });
    wm.mesh.instanceMatrix.needsUpdate = true;
    wm.fade.value = range(e, 0.45, 0.95);
  };

  /* ---- cassetta, lettore e televisore ---- */
  const slot = W.vcr.slot;
  const hover = slot.clone().add(new THREE.Vector3(0, 9, 26));
  const mouth = slot.clone().add(new THREE.Vector3(0, 0, 9));
  const inside = slot.clone().add(new THREE.Vector3(0, 0, -9));
  let lastV = -1, displayOn = false;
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
    const on = range(v, 0.5, 0.62);
    const stat = on <= 0 ? 0 : on < 1 ? 0.9 : 0.06 + 0.5 * (1 - range(v, 0.62, 0.72));
    const el = tvEl();
    const playing = !!el?.classList.contains('is-playing');
    W.tv.painter.draw(on, stat, playing, (now - t0) / 1000);
    W.tv.screenTex.needsUpdate = true;
    W.tv.glow.intensity = playing ? 6 : on * 14;
    const power = on > 0.95;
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
  const placeTvScreen = (visible: boolean) => {
    const el = tvEl();
    if (!el) return;
    if (!visible) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; return; }
    const xs: number[] = [], ys2: number[] = [];
    for (const c of corners) {
      pt.copy(c).applyMatrix4(W.tv.screen.matrixWorld).project(camera);
      xs.push((pt.x + 1) / 2 * vw); ys2.push((1 - pt.y) / 2 * vh);
    }
    el.style.visibility = 'visible';
    el.style.left = `${Math.min(...xs)}px`; el.style.top = `${Math.min(...ys2)}px`;
    el.style.width = `${Math.abs(xs[1] - xs[0])}px`; el.style.height = `${Math.abs(ys2[1] - ys2[0])}px`;
  };

  /* ---- ciclo ---- */
  const last = { x: NaN, y: NaN, z: NaN, lx: NaN, sx: NaN, sy: NaN };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const target = scrollY;
    ys += (target - ys) * 0.16;
    if (Math.abs(target - ys) < 0.4) ys = target;

    const w = locate(ys);
    const A = shotOf(w.a);
    if (w.a === w.b) {
      // carrello lento dentro la scena
      const k = w.a === 0 ? 0 : 1 - 0.06 * w.p;
      cam.pos.copy(A.pos).sub(A.look).multiplyScalar(k).add(A.look);
      cam.look.copy(A.look); cam.sx = A.sx; cam.sy = A.sy;
    } else {
      const B = shotOf(w.b);
      // dal muro la camera parte quando i pezzi sono già partiti
      const t = ease(w.a === 0 ? range(w.t, 0.18, 1) : w.t);
      const Ak = w.a === 0 ? 1 : 0.94;
      const from = A.pos.clone().sub(A.look).multiplyScalar(Ak).add(A.look);
      cam.pos.lerpVectors(from, B.pos, t);
      cam.pos.y += Math.sin(t * Math.PI) * (w.a === 0 ? 10 : 26);
      cam.look.lerpVectors(A.look, B.look, t);
      cam.sx = A.sx + (B.sx - A.sx) * t; cam.sy = A.sy + (B.sy - A.sy) * t;
    }
    // un filo di parallasse col mouse
    pointer.sx += (pointer.x - pointer.sx) * 0.05; pointer.sy += (pointer.y - pointer.sy) * 0.05;
    camera.position.set(cam.pos.x + pointer.sx * 2.2, cam.pos.y - pointer.sy * 1.4, cam.pos.z);
    camera.lookAt(cam.look);
    camera.setViewOffset(vw, vh, -cam.sx * vw, cam.sy * vh, vw, vh);

    // muro
    const ids = stage.segs.map((s) => s.id);
    const iv = ids.indexOf('video'), iq = ids.indexOf('quaderno');
    wallAt(w.a === 0 && w.b === 1 ? range(w.t, 0, 0.62) : w.a === 0 && w.b === 0 ? 0 : 1);

    // il quaderno 3D si dissolve mentre arriva quello sfogliabile
    const nb = w.a === iq && w.b === iq ? 1
      : w.b === iq && w.a !== iq ? smooth(range(w.t, 0.55, 0.9))
      : w.a === iq && w.b !== iq ? 1 - smooth(range(w.t, 0, 0.35)) : 0;
    W.notebook.fade.forEach((u) => { u.value = nb; });
    W.notebook.group.visible = nb < 0.999;

    // video: avanzamento nel tratto della scena (0 prima, 1 dopo)
    const sv = stage.segs[iv];
    const v = clamp01((ys - sv.start) / Math.max(1, sv.end - sv.start));
    const near = w.a >= iv - 1 && w.b <= iv + 1;
    const animating = near && videoAt(v, now);
    placeTvScreen(w.a === iv && w.b === iv);

    const moved = Math.abs(camera.position.x - last.x) + Math.abs(camera.position.y - last.y) + Math.abs(camera.position.z - last.z)
      + Math.abs(cam.look.x - last.lx) + Math.abs(cam.sx - last.sx) * 100 + Math.abs(cam.sy - last.sy) * 100;
    if (moved > 1e-3 || dirty || animating || gsap.isTweening(W.dvds.map((d) => d.mesh.position))) {
      Object.assign(last, { x: camera.position.x, y: camera.position.y, z: camera.position.z, lx: cam.look.x, sx: cam.sx, sy: cam.sy });
      dirty = false;
      renderer.render(W.scene, camera);
    }
  };

  resize();
  addEventListener('resize', resize);
  addEventListener('pointermove', onPointer, { passive: true });
  addEventListener('desk:dvd', onDvd);
  raf = requestAnimationFrame(frame);
  // il primo fotogramma è pronto: il canvas compare
  requestAnimationFrame(() => canvas.classList.add('is-ready'));

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('resize', resize);
    removeEventListener('pointermove', onPointer);
    removeEventListener('desk:dvd', onDvd);
    renderer.dispose();
  };
}
