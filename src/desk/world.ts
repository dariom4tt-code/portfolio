/*
 * La scrivania: oggetti costruiti in codice (nessun modello esterno). Unità: centimetri, piano a y = 0.
 *
 *   televisore + videoregistratore (sinistra, dietro)      monitor CRT + tastiera (destra, dietro)
 *   cassetta VHS davanti al lettore
 *   fascicolo (sinistra, davanti)     quaderno (centro, davanti)     DVD sparsi (destra, davanti)
 * Ogni oggetto ha il suo spazio: nessuna sovrapposizione, anche con il quaderno aperto.
 *
 * La prima schermata guarda una parete a retino: dopo l'apertura del DVD si apre un buco e la camera ci passa.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { projectOrder, notebook as NOTEBOOK } from '../data/site';
import * as T from './textures';
import * as B from './board';
import { DvdPile, DVD } from './dvdPile';

/** stesso ordine della lista dei progetti (un solo punto in cui si decide) */
export const ORDER = projectOrder;

const tex = (c: HTMLCanvasElement, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const std = (color: string | number, rough = 0.6, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const shadow = <O extends THREE.Object3D>(o: O, cast = true, receive = true) => {
  o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = cast; m.receiveShadow = receive; } });
  return o;
};
const rbox = (w: number, h: number, d: number, r = 0.6) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));

/** schermo bombato di un CRT */
function crtGlass(w: number, h: number, bulge: number) {
  const g = new THREE.PlaneGeometry(w, h, 24, 18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2);
    p.setZ(i, bulge * (1 - x * x * 0.85) * (1 - y * y * 0.85));
  }
  g.computeVertexNormals();
  return g;
}

/** un foglio del quaderno: gira intorno alla spirale e si curva mentre gira */
export interface Leaf { geo: THREE.BufferGeometry; group: THREE.Group; y: number; angle: number; curl?: number }
export const LEAF = { w: 21.4, d: 29, seg: 24 };

/**
 * foglio piatto (angolo 0, a destra della spirale) o girato (angolo π, a sinistra): la punta resta indietro.
 * curl (cm): l'angolo libero in basso a destra si solleva appena, come per invitare a girare la pagina.
 */
export function bendLeaf(l: Leaf, angle: number, curl = 0) {
  if (Math.abs(angle - l.angle) < 1e-4 && Math.abs(curl - (l.curl ?? 0)) < 1e-3) return;
  l.angle = angle; l.curl = curl;
  const pos = l.geo.attributes.position as THREE.BufferAttribute;
  const n = LEAF.seg, du = LEAF.w / n, lag = 0.55 * Math.sin(Math.min(angle, Math.PI));
  let x = 0, y = 0;
  const xs = [0], ys = [0];
  for (let j = 1; j <= n; j++) {
    const a = angle - lag * (j / n);
    x += Math.cos(a) * du; y += Math.sin(a) * du;
    xs.push(x); ys.push(y);
  }
  for (let i = 0; i < pos.count; i++) {
    const j = i % (n + 1);
    let px = xs[j], py = ys[j];
    if (curl > 0) {
      // solo l'angolo: cresce verso il bordo libero e verso il lato davanti (z positivo)
      const u = j / n, v = (pos.getZ(i) + LEAF.d / 2) / LEAF.d;
      const k = Math.max(0, (u - 0.55) / 0.45) ** 2 * Math.max(0, (v - 0.5) / 0.5) ** 2;
      py += curl * k; px -= curl * k * 0.35;
    }
    pos.setX(i, px); pos.setY(i, py);
  }
  pos.needsUpdate = true;
  l.geo.computeVertexNormals();
}

/** pezzi che si staccano dal buco: posizione di partenza, velocità, rotazione, forma */
export interface Debris { mesh: THREE.InstancedMesh; pos: THREE.Vector3[]; vel: THREE.Vector3[]; spin: THREE.Vector3[]; size: THREE.Vector3[]; start: number[] }

export interface World {
  scene: THREE.Scene;
  key: THREE.DirectionalLight;
  tv: { group: THREE.Group; screen: THREE.Mesh; screenTex: THREE.CanvasTexture; painter: T.TvScreen; glow: THREE.PointLight; led: THREE.MeshStandardMaterial };
  vcr: { group: THREE.Group; led: THREE.MeshStandardMaterial; display: THREE.MeshBasicMaterial; flap: THREE.Mesh; slot: THREE.Vector3 };
  cassette: THREE.Mesh;
  cassetteRest: { pos: THREE.Vector3; rot: THREE.Euler };
  monitor: { group: THREE.Group; screen: THREE.Mesh; painter: T.MonitorScreen; screenTex: THREE.CanvasTexture; glow: THREE.PointLight; led: THREE.MeshStandardMaterial };
  folder: THREE.Mesh;
  notebook: { group: THREE.Group; leaves: Leaf[]; hinge: THREE.Vector3 };
  dvds: { id: string; mesh: THREE.Group; contact: THREE.Mesh }[];
  dvdArea: THREE.Vector3;
  pile: DvdPile;
  wall: {
    mesh: THREE.InstancedMesh; base: THREE.Matrix4[]; vel: THREE.Vector3[]; spin: THREE.Vector3[]; start: number[]; near: number[]; center: THREE.Vector3;
    depth: number; glow: THREE.PointLight;
    shards: Debris; sparks: { points: THREE.Points; base: Float32Array; vel: Float32Array; start: Float32Array; mat: THREE.PointsMaterial };
  };
  /** load(): carica l'illustrazione della bacheca (una volta); ready: è sulla bacheca (si ridisegna la scena) */
  board: { group: THREE.Group; surface: THREE.Mesh; spot: THREE.SpotLight; size: [number, number]; load: () => Promise<void>; ready: Promise<void> };
  anchors: Record<string, THREE.Vector3>;
  /** il legno della scrivania è pronto (si ridisegna la scena) */
  woodReady: Promise<void>;
}

export function buildWorld(mobile: boolean): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0A0D0E');
  scene.fog = new THREE.Fog('#0A0D0E', 190, 520);

  /*
   * ---- luci: stanza di un investigatore, di notte ----
   * principale morbida e appena calda (una lampada fuori campo), ambiente freddo e debolissimo, un filo di luce verde
   * da dietro che stacca gli oggetti dal fondo; i riflessi verdi veri vengono dagli schermi quando si accendono.
   */
  scene.add(new THREE.HemisphereLight('#A9C2D6', '#0A0D0E', 0.42));
  scene.add(new THREE.AmbientLight('#6d808e', 0.16));
  const key = new THREE.DirectionalLight('#FFF1E4', 2.2);
  key.position.set(-70, 150, 110);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -130, right: 130, top: 90, bottom: -90, near: 10, far: 420 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.4;
  // ombre morbide (desktop); sul telefono il filtro semplice
  key.shadow.radius = mobile ? 1 : 3;
  scene.add(key);
  // orizzontale: illumina fianchi e retro degli oggetti ma non il piano (niente riflesso verde radente sul legno)
  const rim = new THREE.DirectionalLight('#A7E8A1', 0.4);
  rim.position.set(90, 0, -130);
  scene.add(rim);
  // pozza di luce calda sul centro della scrivania: gli oggetti importanti sono più illuminati dei bordi
  const pool = new THREE.SpotLight('#FFE6CC', mobile ? 0.7 : 0.85, 0, 0.62, 1, 0);
  pool.position.set(-10, 190, 70);
  pool.target.position.set(4, 0, 6);
  scene.add(pool, pool.target);

  /* ---- stanza e scrivania ---- */
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(520, 260), new THREE.MeshBasicMaterial({ map: tex(T.backdropTexture()), fog: true }));
  backdrop.position.set(0, 60, -92);
  scene.add(backdrop);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), std('#070909', 0.95));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -76; floor.receiveShadow = true;
  scene.add(floor);

  // legno scuro: colore, rilievo e ruvidità dalla stessa venatura (telefono: metà risoluzione). Si disegna a fette dopo
  // il primo fotogramma; intanto mappe da un pixel con gli stessi canali (lo shader non si ricompila allo scambio)
  const deskMat = new THREE.MeshStandardMaterial({
    map: tex(T.solid('#281f19')), bumpMap: tex(T.solid('#969696'), false), bumpScale: mobile ? 0.5 : 0.6,
    roughnessMap: tex(T.solid('#00a500'), false), roughness: 1, metalness: 0,
  });
  const woodReady = new Promise<void>((res) => setTimeout(res, 120))
    .then(() => (mobile ? T.woodMaps(1024, 512) : T.woodMaps(2048, 1024)))
    .then((w) => {
      const swap = (k: 'map' | 'bumpMap' | 'roughnessMap', c: HTMLCanvasElement, srgb: boolean) => { deskMat[k]?.dispose(); deskMat[k] = tex(c, srgb); };
      swap('map', w.color, true); swap('bumpMap', w.bump, false); swap('roughnessMap', w.rough, false);
    });
  // spigoli appena smussati
  const desk = new THREE.Mesh(new RoundedBoxGeometry(210, 4, 104, 4, 1.4), deskMat);
  desk.position.set(0, -2, 0);
  desk.receiveShadow = true;
  scene.add(desk);
  for (const [x, z] of [[-98, -44], [98, -44], [-98, 44], [98, 44]]) {
    const leg = shadow(new THREE.Mesh(new THREE.BoxGeometry(4, 72, 4), std('#121718', 0.5, 0.4)));
    leg.position.set(x, -40, z);
    scene.add(leg);
  }

  const plastic = std('#1B2124', 0.55);
  const plasticDark = std('#101416', 0.6);

  /* ---- videoregistratore ---- */
  const vcr = new THREE.Group();
  vcr.position.set(-62, 0, -24);
  vcr.add(shadow(new THREE.Mesh(rbox(44, 9, 30, 0.8), plastic)));
  vcr.children[0].position.y = 4.5;
  const slotBox = new THREE.Mesh(new THREE.BoxGeometry(21, 2.4, 0.5), std('#050607', 0.9));
  slotBox.position.set(-6, 6, 15.05);
  vcr.add(slotBox);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(20.4, 2, 0.4), std('#22292c', 0.4, 0.3));
  flap.geometry.translate(0, -1, 0);
  flap.position.set(-6, 7, 15.3);
  vcr.add(flap);
  const displayMat = new THREE.MeshBasicMaterial({ map: tex(T.vcrDisplay('■ STOP 00:00', false)), toneMapped: false });
  const display = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), displayMat);
  display.position.set(12, 5.6, 15.1);
  vcr.add(display);
  const ledMat = new THREE.MeshStandardMaterial({ color: '#1d2a1f', emissive: '#A7E8A1', emissiveIntensity: 0 });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.3), ledMat);
  led.position.set(19, 5.6, 15.1);
  vcr.add(led);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 0.5), plasticDark);
    b.position.set(6 + i * 3, 2.4, 15.1);
    vcr.add(b);
  }
  scene.add(vcr);

  /* ---- televisore CRT sopra il lettore ---- */
  const tv = new THREE.Group();
  tv.position.set(-62, 9, -28);
  const tvFront = shadow(new THREE.Mesh(rbox(50, 41, 18, 2.4), plastic));
  tvFront.position.set(0, 20.5, 4);
  const tvBack = shadow(new THREE.Mesh(rbox(38, 31, 26, 4), plasticDark));
  tvBack.position.set(0, 21, -16);
  tv.add(tvFront, tvBack);
  // cornice profonda: un anello in rilievo intorno al tubo, con le pareti interne che scendono verso il vetro
  const ring = (w: number, h: number, r: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2);
    sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    return sh;
  };
  // (lo smusso allarga il bordo esterno e stringe il foro di 0,6: il foro finito resta appena più grande del vetro)
  const bezelShape = ring(40.6, 32, 3);
  bezelShape.holes.push(ring(37.6, 28.6, 2.8) as unknown as THREE.Path);
  const bezel = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(bezelShape, {
    depth: 2.2, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: mobile ? 1 : 3, curveSegments: mobile ? 4 : 8,
  }), std('#14191b', 0.48)), false, true);
  bezel.position.set(-3.5, 22, 12.4);
  tv.add(bezel);
  // fondo nero opaco dietro il vetro (la maschera del tubo)
  const mask = new THREE.Mesh(new THREE.PlaneGeometry(37, 28), new THREE.MeshStandardMaterial({ color: '#030505', roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  mask.position.set(-3.5, 22, 13.05);
  tv.add(mask);
  const painter = new T.TvScreen();
  painter.draw(0, 0, false, 0);
  const screenTex = tex(painter.canvas);
  const screen = new THREE.Mesh(crtGlass(36, 27, 1.1), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.set(-3.5, 22, 13.4);
  tv.add(screen);
  // vetro bombato: un riflesso morbido della stanza, appena percettibile (sopra lo schermo, sotto il player HTML)
  const glassTex = tex(T.crtReflection(), true);
  const glassMat = new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const glass = new THREE.Mesh(crtGlass(36, 27, 1.1), glassMat);
  glass.position.set(-3.5, 22, 13.48);
  tv.add(glass);
  // pannello comandi a destra: due manopole, tasti a pressione, LED di accensione, griglia dell'altoparlante, prese
  const knobMat = std('#252c2f', 0.38, 0.35);
  for (const [y, r] of [[31, 2], [25.4, 1.5]] as const) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, 1.8, mobile ? 16 : 28), knobMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(21, y, 13.9);
    // tacca di riferimento
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.3, r * 0.8, 0.2), std('#9aa3a0', 0.5));
    notch.position.set(21, y + r * 0.45, 14.85);
    tv.add(knob, notch);
  }
  const btnMat = std('#1d2326', 0.45);
  for (let i = 0; i < 4; i++) {
    const btn = shadow(new THREE.Mesh(rbox(1.5, 1, 0.9, 0.25), btnMat), false, false);
    btn.position.set(18.9 + i * 1.4, 21, 13.3);
    tv.add(btn);
  }
  // tasto di accensione e LED
  const power = shadow(new THREE.Mesh(rbox(3.6, 1.6, 1, 0.35), btnMat), false, false);
  power.position.set(20, 4.4, 13.3);
  const tvLed = new THREE.MeshStandardMaterial({ color: '#1c2a1e', emissive: '#7BE08A', emissiveIntensity: 0, roughness: 0.3 });
  const ledDot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.4, 12), tvLed);
  ledDot.rotation.x = Math.PI / 2;
  ledDot.position.set(23.2, 4.4, 13.2);
  tv.add(power, ledDot);
  // griglia dell'altoparlante: lamiera forata (texture con i fori, in rilievo)
  const grille = T.speakerGrille();
  const grilleMat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex(grille), bumpMap: tex(grille, false), bumpScale: 0.4, roughness: 0.7,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const grillePlate = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 10.5), grilleMat);
  grillePlate.position.set(21, 12.6, 13.02);
  tv.add(grillePlate);
  // due prese (cuffia e antenna) sotto il bordo del tubo
  for (const x of [-20, -17.4]) {
    const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 14), std('#05080a', 0.6, 0.3));
    jack.rotation.x = Math.PI / 2;
    jack.position.set(x, 3.4, 13.05);
    tv.add(jack);
  }
  const glow = new THREE.PointLight('#A7E8A1', 0, 120, 1.6);
  glow.position.set(-3.5, 22, 30);
  tv.add(glow);
  scene.add(tv);

  /* ---- cassetta VHS, davanti al lettore ---- */
  const cTop = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 });
  const cSide = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 });
  const cBlack = std('#141617', 0.5);
  const cassette = shadow(new THREE.Mesh(new THREE.BoxGeometry(18.7, 2.5, 10.3), [cBlack, cBlack, cTop, cBlack, cSide, cBlack]));
  void T.cassetteTop().then((c) => { cTop.map = tex(c); cTop.needsUpdate = true; });
  void T.cassetteSpine().then((c) => { cSide.map = tex(c); cSide.needsUpdate = true; });
  const cassetteRest = { pos: new THREE.Vector3(-76, 1.25, 4), rot: new THREE.Euler(0, 0.32, 0) };
  cassette.position.copy(cassetteRest.pos);
  cassette.rotation.copy(cassetteRest.rot);
  scene.add(cassette);

  /* ---- monitor CRT e tastiera ---- */
  const monitor = new THREE.Group();
  monitor.position.set(58, 0, -26);
  monitor.rotation.y = -0.22;
  // plastica beige appena ingiallita dal tempo: fronte, retro e base in tre toni vicini
  const beige = std('#C6BFAB', 0.6), beigeBack = std('#B8B09B', 0.66), beigeBase = std('#B2AA95', 0.66);
  const mFront = shadow(new THREE.Mesh(rbox(42, 36, 14, 2), beige));
  mFront.position.set(0, 21, 5);
  const mBack = shadow(new THREE.Mesh(rbox(32, 28, 22, 4), beigeBack));
  mBack.position.set(0, 21, -12);
  const mBase = shadow(new THREE.Mesh(rbox(26, 3, 22, 1), beigeBase));
  mBase.position.set(0, 1.5, 0);
  // cornice interna scura e profonda intorno al tubo (come la TV), il vetro resta incassato
  const mRing = ring(33.4, 26.2, 2.6);
  mRing.holes.push(ring(31.7, 24.2, 2.4) as unknown as THREE.Path);
  const mBezel = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(mRing, {
    depth: 1.1, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.5, bevelSegments: mobile ? 1 : 3, curveSegments: mobile ? 4 : 8,
  }), std('#2a2c29', 0.55)), false, true);
  mBezel.position.set(0, 22.5, 11.7);
  const mMask = new THREE.Mesh(new THREE.PlaneGeometry(31.8, 24.4), new THREE.MeshStandardMaterial({ color: '#030505', roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  mMask.position.set(0, 22.5, 12.05);
  const mPainter = new T.MonitorScreen();
  const OFF = T.MONITOR_OFF;
  mPainter.draw(OFF);
  const mTex = tex(mPainter.canvas);
  const mScreen = new THREE.Mesh(crtGlass(30.5, 23, 0.9), new THREE.MeshBasicMaterial({ map: mTex, toneMapped: false }));
  mScreen.position.set(0, 22.5, 12.6);
  void T.loadFonts().then(() => { mPainter.draw(OFF); mTex.needsUpdate = true; });
  const mGlass = new THREE.Mesh(crtGlass(30.5, 23, 0.9), new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  mGlass.position.set(0, 22.5, 12.68);
  // interruttore, LED di accensione e una rotella della luminosità sotto lo schermo, a destra
  const mSwitch = shadow(new THREE.Mesh(rbox(3.2, 1.5, 0.9, 0.3), beigeBack), false, false);
  mSwitch.position.set(13.5, 6, 12.1);
  const mLed = new THREE.MeshStandardMaterial({ color: '#1c2a1e', emissive: '#7BE08A', emissiveIntensity: 0, roughness: 0.3 });
  const mLedDot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 12), mLed);
  mLedDot.rotation.x = Math.PI / 2;
  mLedDot.position.set(17, 6, 12.05);
  const mWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.7, 20), std('#8e8775', 0.6));
  mWheel.rotation.x = Math.PI / 2;
  mWheel.position.set(9.6, 6, 12.05);
  // feritoie di aerazione sul dorso
  const vents = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(18, 0.25, 0.7), std('#3d3a33', 0.8));
    v.position.set(0, 35.02, -19 + i * 2.2);
    vents.add(v);
  }
  // bagliore verde dello schermo acceso
  const mGlow = new THREE.PointLight('#7BE08A', 0, 70, 2);
  mGlow.position.set(0, 22, 26);
  monitor.add(mFront, mBack, mBase, mBezel, mMask, mScreen, mGlass, mSwitch, mLedDot, mWheel, vents, mGlow);
  scene.add(monitor);

  const m4 = new THREE.Matrix4();
  /* ---- tastiera: disposizione vera (Backspace, Tab, Invio, Maiusc, barra spaziatrice), tasti scolpiti ---- */
  const kb = new THREE.Group();
  kb.position.set(56, 0, 0);
  kb.rotation.y = -0.12;
  const TILT = 0.05;
  const kbBase = shadow(new THREE.Mesh(rbox(46, 2.4, 16, 0.8), std('#BAB29E', 0.68)));
  kbBase.position.y = 1.2;
  kbBase.rotation.x = TILT;
  kb.add(kbBase);
  // un tasto: tronco di piramide (il cappuccio si stringe verso l'alto), larghezza in unità
  const U = 2.75, GAP = 0.36, KH = 1.05, INSET = 0.3;
  const keycap = (wu: number) => {
    const g = new THREE.BoxGeometry(wu * U - GAP, KH, U - GAP);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) {
      p.setX(i, p.getX(i) - Math.sign(p.getX(i)) * INSET);
      p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * INSET);
    }
    g.computeVertexNormals();
    return g;
  };
  const ROWS: number[][] = [
    [...Array(13).fill(1), 2],
    [1.5, ...Array(12).fill(1), 1.5],
    [1.75, ...Array(11).fill(1), 2.25],
    [2.25, ...Array(10).fill(1), 2.75],
    [1.5, 1, 1.5, 7, 1.5, 1, 1.5],
  ];
  const alpha = new THREE.Color('#D5CEBD'), mod = new THREE.Color('#A39C8A');
  const parts: THREE.BufferGeometry[] = [];
  ROWS.forEach((row, r) => {
    const z = -5.5 + r * U;
    let x = -(15 * U) / 2;
    row.forEach((wu, i) => {
      const g = keycap(wu);
      const isMod = wu !== 1 || r === 4 ? !(r === 4 && wu === 7) : false;
      const col = isMod ? mod : alpha;
      const cols = new Float32Array(g.attributes.position.count * 3);
      for (let k = 0; k < cols.length; k += 3) { cols[k] = col.r; cols[k + 1] = col.g; cols[k + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      // il tasto segue l'inclinazione della base: affonda di un terzo, sporge il resto
      const top = 2.4 - z * TILT;
      g.applyMatrix4(new THREE.Matrix4().makeRotationX(TILT).setPosition(x + (wu * U) / 2, top + KH / 2 - 0.35, z));
      parts.push(g);
      x += wu * U;
      void i;
    });
  });
  const keys = shadow(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })));
  parts.forEach((g) => g.dispose());
  kb.add(keys);
  scene.add(kb);
  // cavo della tastiera: dal retro, steso sul piano con una curva morbida, verso il retro del monitor
  kb.updateMatrixWorld(true);
  const kbOut = kb.localToWorld(new THREE.Vector3(-3, 1.4, -8.3));
  const kbCable = new THREE.CatmullRomCurve3([
    kbOut, kbOut.clone().add(new THREE.Vector3(-0.6, -1.0, -2.4)), new THREE.Vector3(kbOut.x - 3, 0.24, kbOut.z - 6),
    new THREE.Vector3(kbOut.x - 8, 0.24, kbOut.z - 11), new THREE.Vector3(kbOut.x - 9, 0.24, -26), new THREE.Vector3(kbOut.x - 5, 0.24, -38),
  ]);
  scene.add(shadow(new THREE.Mesh(new THREE.TubeGeometry(kbCable, 60, 0.24, 8), std('#968f7e', 0.7)), true, false));

  /* ---- mouse con tappetino, a destra della tastiera ---- */
  const pad = shadow(new THREE.Mesh(rbox(18, 0.4, 15, 0.2), std('#111719', 0.9)), false, true);
  pad.position.set(91, 0.2, 4);
  pad.rotation.y = -0.1;
  scene.add(pad);
  const mouse = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), std('#C6BFAB', 0.5));
  shell.scale.set(3.1, 1.7, 5.2);
  shell.position.y = 0.4;
  const split = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 2.6), std('#8f9895', 0.6));
  split.position.set(0, 2.05, -2.6);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 16), std('#3a4245', 0.4));
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 2.05, -2.2);
  mouse.add(shadow(shell), split, wheel);
  mouse.position.set(91, 0.4, 5);
  mouse.rotation.y = -0.18;
  scene.add(mouse);
  // filo: dal mouse dietro la tastiera, verso il monitor
  const cable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(90.2, 0.9, 0), new THREE.Vector3(89, 0.4, -6), new THREE.Vector3(84, 0.4, -12), new THREE.Vector3(74, 0.4, -16), new THREE.Vector3(66, 0.6, -24),
  ]);
  scene.add(shadow(new THREE.Mesh(new THREE.TubeGeometry(cable, 40, 0.22, 8), std('#968f7e', 0.7)), true, false));

  /* ---- fascicolo aperto con foto e dati ---- */
  const folderTop = new THREE.MeshStandardMaterial({ color: '#B9C4BF', roughness: 0.85 });
  const folder = shadow(new THREE.Mesh(new THREE.BoxGeometry(46, 0.6, 31.4), [std('#9DA9A4', 0.9), std('#9DA9A4', 0.9), folderTop, std('#9DA9A4', 0.9), std('#9DA9A4', 0.9), std('#9DA9A4', 0.9)]));
  void T.folderTexture().then((c) => { folderTop.map = tex(c); folderTop.color.set('#ffffff'); folderTop.needsUpdate = true; });
  folder.position.set(-36, 0.3, 30);
  folder.rotation.y = 0.08;
  scene.add(folder);

  /* ---- quaderno a spirale: copertina e fogli girano intorno alla spirale (lato sinistro) ---- */
  const notebook = new THREE.Group();
  notebook.position.set(26, 0, 32);
  notebook.rotation.y = -0.1;
  const nbBack = shadow(new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, 29.6), std('#22302B', 0.8)));
  nbBack.position.y = 0.15;
  const block = shadow(new THREE.Mesh(new THREE.BoxGeometry(21.4, 1, 29), std('#DADFD8', 0.95)));
  // il blocco resta un filo sotto i fogli: l'ultimo foglio non deve stare alla stessa altezza (tremolio)
  block.position.set(0.3, 0.7, 0);
  notebook.add(nbBack, block);
  const hinge = new THREE.Vector3(-10.6, 1.3, 0);
  const leaves: Leaf[] = [];
  const pageMat = (side: THREE.Side, back: boolean) => {
    const m = new THREE.MeshStandardMaterial({ color: '#E6EAE5', roughness: 0.9, side });
    if (back) m.userData.back = true;
    return m;
  };
  const setMap = (m: THREE.MeshStandardMaterial, c: HTMLCanvasElement) => {
    const t = tex(c);
    if (m.userData.back) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; }
    m.map = t; m.color.set('#ffffff'); m.needsUpdate = true;
  };
  const items = NOTEBOOK;
  // fogli dal basso: n fogli di pagine + la copertina in cima
  // copertina: fuori la copertina, dentro il testo del primo cliente
  // foglio i: davanti le immagini del cliente i, dietro il testo del cliente i+1 (l'ultimo è vuoto)
  const faces: [() => Promise<HTMLCanvasElement>, () => Promise<HTMLCanvasElement>][] = [
    [T.notebookCover, () => T.notebookTextPage(items[0], 0)],
    ...items.map((it, i) => [() => T.notebookVisualPage(it), () => (items[i + 1] ? T.notebookTextPage(items[i + 1], i + 1) : T.notebookBlankPage())] as [() => Promise<HTMLCanvasElement>, () => Promise<HTMLCanvasElement>]),
  ];
  const count = faces.length;
  faces.forEach(([front, back], i) => {
    // (righe lungo il lato: l'angolo che si solleva si piega morbido)
    const geo = new THREE.PlaneGeometry(LEAF.w, LEAF.d, LEAF.seg, 8);
    geo.rotateX(-Math.PI / 2);
    geo.translate(LEAF.w / 2, 0, 0);
    // uv: u lungo il foglio dalla spirale verso il bordo, v dall'alto in basso
    const fm = i === 0 ? new THREE.MeshStandardMaterial({ color: '#22302B', roughness: 0.8, side: THREE.FrontSide }) : pageMat(THREE.FrontSide, false);
    const bm = pageMat(THREE.BackSide, true);
    void front().then((c) => setMap(fm, c));
    void back().then((c) => setMap(bm, c));
    const g = new THREE.Group();
    const f = new THREE.Mesh(geo, fm), bk = new THREE.Mesh(geo, bm);
    // i fogli fanno ombra sulla scrivania e sul blocco, ma non la ricevono: niente righe sulla pagina
    f.castShadow = true;
    g.add(f, bk);
    // il primo foglio (copertina) sta in cima alla pila
    const y = hinge.y + (count - 1 - i) * 0.06;
    g.position.set(hinge.x, y, hinge.z);
    notebook.add(g);
    leaves.push({ geo, group: g, y, angle: -1 });
  });
  leaves.forEach((l) => bendLeaf(l, 0));
  const ringMat = std('#AEB8B4', 0.3, 0.8);
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(1.3, 0.2, 6, 16), ringMat, 16);
  for (let i = 0; i < 16; i++) {
    m4.makeRotationX(0).setPosition(hinge.x, hinge.y, -13.2 + i * 1.78);
    rings.setMatrixAt(i, m4);
  }
  rings.castShadow = true;
  notebook.add(rings);
  scene.add(notebook);

  /* ---- DVD sulla scrivania: custodie rigide, indipendenti, appoggiate secondo il loro spessore ---- */
  const dvdArea = new THREE.Vector3(74, 0, 32);
  const pile = new DvdPile(ORDER.map((p) => p.id), dvdArea);
  // plastica nera semilucida; sul telefono senza vernice trasparente
  const caseMat = mobile
    ? new THREE.MeshStandardMaterial({ color: '#0d1214', roughness: 0.4, metalness: 0 })
    : new THREE.MeshPhysicalMaterial({ color: '#0b1012', roughness: 0.45, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.32 });
  const caseGeo = new RoundedBoxGeometry(DVD.w, DVD.t, DVD.l, 3, 0.34);
  const coverGeo = new THREE.PlaneGeometry(DVD.w - 0.5, DVD.l - 0.5);
  const filmGeo = new THREE.PlaneGeometry(DVD.w - 0.22, DVD.l - 0.22);
  // pellicola della custodia: un riflesso appena percettibile sopra la copertina
  const filmMat = new THREE.MeshPhysicalMaterial({ color: '#e8f2f6', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.07, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const contactTex = tex(T.contactShadow(), false);
  const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, color: '#000000', transparent: true, opacity: 0.55, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const contactGeo = new THREE.PlaneGeometry(DVD.w + 5, DVD.l + 5);
  contactGeo.rotateX(-Math.PI / 2);
  const dvds = ORDER.map((p, i) => {
    const coverMat = new THREE.MeshStandardMaterial({ color: '#1a2224', roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const spineMat = new THREE.MeshStandardMaterial({ color: '#121a1c', roughness: 0.5 });
    void T.projectCover(p).then((c) => { coverMat.map = tex(c); coverMat.color.set('#ffffff'); coverMat.needsUpdate = true; });
    void T.projectSpine(p).then((c) => { spineMat.map = tex(c); spineMat.color.set('#ffffff'); spineMat.needsUpdate = true; });
    const g = new THREE.Group();
    // dorso sul lato lungo sinistro (-x); copertina inserita sotto la pellicola, un filo sopra la plastica
    const body = shadow(new THREE.Mesh(caseGeo, [caseMat, spineMat, caseMat, caseMat, caseMat, caseMat]));
    const cover = new THREE.Mesh(coverGeo, coverMat);
    cover.rotation.x = -Math.PI / 2; cover.position.y = DVD.t / 2 + 0.012; cover.receiveShadow = true;
    const film = new THREE.Mesh(filmGeo, filmMat);
    film.rotation.x = -Math.PI / 2; film.position.y = DVD.t / 2 + 0.03;
    g.add(body, cover, film);
    const rest = pile.rest(i);
    g.position.copy(rest.pos); g.quaternion.copy(rest.quat);
    scene.add(g);
    // ombra di contatto sul piano: segue la custodia e sparisce mentre sale
    const contact = new THREE.Mesh(contactGeo, contactMat.clone());
    contact.position.set(rest.pos.x, 0.03, rest.pos.z); contact.rotation.y = new THREE.Euler().setFromQuaternion(rest.quat, 'YXZ').y;
    contact.renderOrder = -1;
    scene.add(contact);
    return { id: p.id, mesh: g, contact };
  });

  /* ---- ombre di contatto degli oggetti principali: il punto in cui toccano il piano resta più scuro ---- */
  const ground = (w: number, d: number, x: number, z: number, ry: number, opacity: number) => {
    const geo = new THREE.PlaneGeometry(w * 1.36 + 2, d * 1.36 + 2);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, contactMat.clone());
    (m.material as THREE.MeshBasicMaterial).opacity = opacity;
    m.position.set(x, 0.02, z); m.rotation.y = ry; m.renderOrder = -1;
    scene.add(m);
  };
  ground(44, 30, -62, -24, 0, 0.6); // videoregistratore (sotto la TV)
  ground(26, 22, 58, -26, -0.22, 0.65); // base del monitor
  ground(46, 16, 56, 0, -0.12, 0.5); // tastiera
  ground(46, 31.4, -36, 30, 0.08, 0.42); // fascicolo
  ground(22, 29.6, 26, 32, -0.1, 0.42); // quaderno chiuso
  ground(18, 15, 91, 4, -0.1, 0.3); // tappetino del mouse

  /* ---- parete a retino davanti alla camera della prima schermata: copre tutta la vista ---- */
  const cols = mobile ? 40 : 64, rows = mobile ? 36 : 40;
  const W = 200, H = 130, bw = W / cols, bh = H / rows;
  // il disegno a retino copre il centro (104 × 56, quello che vede la camera); fuori si ripete a specchio
  const TW = 104, TH = 56;
  const wallTex = tex(T.wallTexture());
  wallTex.wrapS = wallTex.wrapT = THREE.MirroredRepeatWrapping;
  const wallMat = new THREE.MeshStandardMaterial({ color: '#0b0f10', map: wallTex, emissive: '#ffffff', emissiveMap: wallTex, emissiveIntensity: 0.9, roughness: 0.9 });
  wallMat.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec4 iuv;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vMapUv = uv * iuv.zw + iuv.xy;
      vEmissiveMapUv = uv * iuv.zw + iuv.xy;`);
  };
  wallMat.customProgramCacheKey = () => 'wall';
  const brick = new THREE.BoxGeometry(1, 1, 1);
  const iuv = new Float32Array(cols * rows * 4);
  const mesh = new THREE.InstancedMesh(brick, wallMat, cols * rows);
  mesh.frustumCulled = false;
  const base: THREE.Matrix4[] = [], vel: THREE.Vector3[] = [], spin: THREE.Vector3[] = [], start: number[] = [];
  // center: centro della faccia anteriore. Il muro è spesso: il buco diventa una galleria da attraversare
  // il muro è lontano dalla scrivania: la camera fa strada nel buco prima di arrivare
  const center = new THREE.Vector3(0, 40, 300);
  const DEPTH = 26;
  // buco frastagliato: raggio di base con punte irregolari (più piccolo della vista, così si vede il bordo)
  const R = 16;
  const lobes = Array.from({ length: 4 }, () => [2 + Math.floor(Math.random() * 6), Math.random() * 6.28, 2 + Math.random() * 3]);
  const holeR = (a: number) => R + lobes.reduce((acc, [f, ph, amp]) => acc + Math.sin(a * f + ph) * amp, 0);
  const near: number[] = [];
  let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    // il bordo del buco è irregolare: la distanza dal centro ha un po' di rumore
    const x = -W / 2 + (c + 0.5) * bw, y = H / 2 - (r + 0.5) * bh;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(center.x + x, center.y + y, center.z - DEPTH / 2), new THREE.Quaternion(), new THREE.Vector3(bw * 0.998, bh * 0.998, DEPTH)); // a muro intero i mattoni combaciano: niente giunture
    base.push(m);
    mesh.setMatrixAt(n, m);
    iuv.set([(x - bw / 2) / TW + 0.5, (y - bh / 2) / TH + 0.5, bw / TW, bh / TH], n * 4);
    const d = Math.hypot(x, y), lim = holeR(Math.atan2(y, x));
    // dentro il buco i pezzi partono dal centro verso fuori; fuori restano fermi ma tremano se sono vicini
    start.push(d < lim ? (d / lim) * 0.5 : 2);
    near.push(Math.max(0, 1 - Math.max(0, d - lim) / 30));
    const out = new THREE.Vector3(x, y, 0).normalize();
    // verso la camera e verso l'esterno, come una parete sfondata dall'altra parte
    vel.push(new THREE.Vector3(out.x * (30 + Math.random() * 60), out.y * (24 + Math.random() * 50), 30 + Math.random() * 90));
    spin.push(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(10));
    n++;
  }
  brick.setAttribute('iuv', new THREE.InstancedBufferAttribute(iuv, 4));
  scene.add(mesh);

  // luce verde dentro la galleria: si accende quando il muro si apre
  const tunnelGlow = new THREE.PointLight('#A7E8A1', 0, 90, 1.4);
  tunnelGlow.position.set(center.x, center.y, center.z - DEPTH / 2);
  scene.add(tunnelGlow);

  // schegge sottili che escono dal buco
  const nShards = mobile ? 220 : 480;
  const shardMat = new THREE.MeshStandardMaterial({ color: '#5f7a72', roughness: 0.5, metalness: 0.2, emissive: '#A7E8A1', emissiveIntensity: 0.06 });
  const shardMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shardMat, nShards);
  shardMesh.frustumCulled = false;
  const shards: Debris = { mesh: shardMesh, pos: [], vel: [], spin: [], size: [], start: [] };
  for (let i = 0; i < nShards; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * holeR(a) * 1.08;
    shards.pos.push(new THREE.Vector3(center.x + Math.cos(a) * r, center.y + Math.sin(a) * r, center.z + (Math.random() - 0.5) * 2));
    const out = 0.6 + Math.random() * 1.4;
    shards.vel.push(new THREE.Vector3(Math.cos(a) * (20 + r * 3) * out, Math.sin(a) * (16 + r * 3) * out, 20 + Math.random() * 120));
    shards.spin.push(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(14));
    // lame sottili: lunghe, strette, piatte
    shards.size.push(new THREE.Vector3(0.6 + Math.random() * 3.6, 0.15 + Math.random() * 0.7, 0.12 + Math.random() * 0.25));
    shards.start.push((r / R) * 0.45 + Math.random() * 0.08);
    m4.makeScale(0, 0, 0);
    shardMesh.setMatrixAt(i, m4);
  }
  scene.add(shardMesh);

  // scintille verdi
  const nSparks = mobile ? 160 : 360;
  const sBase = new Float32Array(nSparks * 3), sVel = new Float32Array(nSparks * 3), sStart = new Float32Array(nSparks);
  for (let i = 0; i < nSparks; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * R * 1.2;
    sBase.set([center.x + Math.cos(a) * r, center.y + Math.sin(a) * r, center.z + 1], i * 3);
    const v = 30 + Math.random() * 90;
    sVel.set([Math.cos(a) * v, Math.sin(a) * v, 10 + Math.random() * 80], i * 3);
    sStart[i] = Math.random() * 0.6;
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sBase), 3));
  const sparkMat = new THREE.PointsMaterial({ color: '#C9F5C4', size: 0.55, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  scene.add(sparks);

  /* ---- bacheca dell'indagine, appesa al muro dietro la scrivania (cornice, fili e puntine sono nell'illustrazione) ---- */
  const board = new THREE.Group();
  // bacheca da 84 cm: in proporzione con TV (50 cm) e monitor (42 cm), appesa sopra la scrivania
  board.position.set(0, 78, -88);
  const [BW, BH] = B.BOARD.size;
  const back = shadow(new THREE.Mesh(new THREE.BoxGeometry(BW - 1, BH - 1, 2.4), std('#16110d', 0.8)));
  back.position.z = -1.3;
  // segnaposto color sughero già come texture: quando arriva l'illustrazione il materiale non si ricompila
  const surfMat = new THREE.MeshStandardMaterial({ map: tex(T.solid('#3a2a1e')), roughness: 0.9 });
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), surfMat);
  board.add(back, surface);
  // l'illustrazione (l'immagine più pesante) non compete con la prima schermata: si carica a browser libero,
  // o prima se la camera si avvicina al finale (Desk chiama load)
  let boardLoad: Promise<void> | null = null, boardDone = () => {};
  const boardReady = new Promise<void>((res) => { boardDone = res; });
  const loadBoard = () => boardLoad ??= T.boardTexture().then((c) => {
    const old = surfMat.map;
    surfMat.map = tex(c); surfMat.needsUpdate = true;
    old?.dispose();
    boardDone();
  });
  if ('requestIdleCallback' in window) requestIdleCallback(() => void loadBoard(), { timeout: 4000 });
  else setTimeout(() => void loadBoard(), 2500);
  // faretto da indagine: si accende nel finale
  const boardSpot = new THREE.SpotLight('#E8F4EC', 0, 260, 0.62, 0.55, 1.2);
  boardSpot.position.set(0, 38, 42);
  boardSpot.target = surface;
  board.add(boardSpot);
  // la bacheca si legge anche da lontano (telefono): niente nebbia
  board.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && 'fog' in m) (m as THREE.MeshStandardMaterial).fog = false; });
  scene.add(board);

  const anchors = {
    wall: center.clone(),
    folder: folder.position.clone(),
    notebook: notebook.position.clone(),
    dvds: dvdArea.clone(),
    desk: new THREE.Vector3(0, 0, 0),
  };

  return {
    scene, key,
    tv: { group: tv, screen, screenTex, painter, glow, led: tvLed },
    vcr: { group: vcr, led: ledMat, display: displayMat, flap, slot: new THREE.Vector3(-68, 6, -8.5) },
    cassette, cassetteRest,
    monitor: { group: monitor, screen: mScreen, painter: mPainter, screenTex: mTex, glow: mGlow, led: mLed },
    folder,
    notebook: { group: notebook, leaves, hinge },
    dvds, dvdArea, pile,
    wall: { mesh, base, vel, spin, start, near, center, depth: DEPTH, glow: tunnelGlow, shards, sparks: { points: sparks, base: sBase, vel: sVel, start: sStart, mat: sparkMat } },
    board: { group: board, surface, spot: boardSpot, size: [BW, BH], load: loadBoard, ready: boardReady },
    anchors,
    woodReady,
  };
}
