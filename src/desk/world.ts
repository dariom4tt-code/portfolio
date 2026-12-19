/*
 * La scrivania: oggetti costruiti in codice (nessun modello esterno). Unità: centimetri, piano a y = 0.
 *
 *   televisore + videoregistratore (sinistra, dietro)      monitor CRT + tastiera (destra, dietro)
 *   cassetta VHS davanti al lettore
 *   fascicolo (centro)          quaderno (centro-destra)          DVD sparsi (destra, davanti)
 *
 * Davanti a tutto, verso la camera della prima schermata, c'è il muro a retino che esplode.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { projects } from '../data/site';
import * as T from './textures';

export const ORDER = [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)];

/** dissolvenza a retino: i frammenti spariscono per quadratini secondo una matrice di Bayer */
export function dissolvable<M extends THREE.Material>(mat: M) {
  const u = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uDissolve = u;
    s.fragmentShader = 'uniform float uDissolve;\n' + s.fragmentShader.replace('void main() {', `void main() {
      if (uDissolve > 0.001) {
        vec2 cell = floor(mod(gl_FragCoord.xy / 3.0, 4.0));
        int k = int(cell.x) + int(cell.y) * 4;
        float bayer[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        if ((bayer[k] + 0.5) / 16.0 < uDissolve) discard;
      }`);
  };
  mat.customProgramCacheKey = () => 'dissolve';
  return u;
}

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

export interface World {
  scene: THREE.Scene;
  key: THREE.DirectionalLight;
  tv: { group: THREE.Group; screen: THREE.Mesh; screenTex: THREE.CanvasTexture; painter: T.TvScreen; glow: THREE.PointLight };
  vcr: { group: THREE.Group; led: THREE.MeshStandardMaterial; display: THREE.MeshBasicMaterial; flap: THREE.Mesh; slot: THREE.Vector3 };
  cassette: THREE.Mesh;
  cassetteRest: { pos: THREE.Vector3; rot: THREE.Euler };
  monitor: THREE.Group;
  folder: THREE.Mesh;
  notebook: { group: THREE.Group; fade: { value: number }[] };
  dvds: { id: string; mesh: THREE.Group; rest: { pos: THREE.Vector3; rot: THREE.Euler } }[];
  dvdArea: THREE.Vector3;
  wall: { mesh: THREE.InstancedMesh; base: THREE.Matrix4[]; vel: THREE.Vector3[]; spin: THREE.Vector3[]; fade: { value: number } };
  anchors: Record<string, THREE.Vector3>;
}

export function buildWorld(mobile: boolean): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0A0D0E');
  scene.fog = new THREE.Fog('#0A0D0E', 190, 520);

  /* ---- luce fredda ---- */
  scene.add(new THREE.HemisphereLight('#BFD8E6', '#0A0D0E', 0.55));
  scene.add(new THREE.AmbientLight('#7d8f9c', 0.25));
  const key = new THREE.DirectionalLight('#E4F1FA', 2.1);
  key.position.set(-70, 150, 110);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -130, right: 130, top: 90, bottom: -90, near: 10, far: 420 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.4;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#A7E8A1', 0.55);
  rim.position.set(90, 60, -120);
  scene.add(rim);

  /* ---- stanza e scrivania ---- */
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(520, 260), new THREE.MeshBasicMaterial({ map: tex(T.backdropTexture()), fog: true }));
  backdrop.position.set(0, 60, -92);
  scene.add(backdrop);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), std('#070909', 0.95));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -76; floor.receiveShadow = true;
  scene.add(floor);

  const deskMat = new THREE.MeshStandardMaterial({ map: tex(T.deskTexture()), roughness: 0.72, metalness: 0.05 });
  const desk = new THREE.Mesh(rbox(210, 4, 104, 1), deskMat);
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
  vcr.position.set(-50, 0, -20);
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
  tv.position.set(-50, 9, -24);
  const tvFront = shadow(new THREE.Mesh(rbox(50, 41, 18, 2.4), plastic));
  tvFront.position.set(0, 20.5, 4);
  const tvBack = shadow(new THREE.Mesh(rbox(38, 31, 26, 4), plasticDark));
  tvBack.position.set(0, 21, -16);
  tv.add(tvFront, tvBack);
  const bezel = new THREE.Mesh(rbox(40, 31.5, 1, 1.6), std('#0B0F10', 0.35));
  bezel.position.set(-3.5, 22, 13);
  tv.add(bezel);
  const painter = new T.TvScreen();
  painter.draw(0, 0, false, 0);
  const screenTex = tex(painter.canvas);
  const screen = new THREE.Mesh(crtGlass(36, 27, 1.1), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.set(-3.5, 22, 13.4);
  tv.add(screen);
  // pannello comandi
  for (const [y, r] of [[30, 2], [23, 1.5]] as const) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.6, 24), std('#2a3236', 0.35, 0.4));
    knob.rotation.x = Math.PI / 2;
    knob.position.set(20, y, 13.6);
    tv.add(knob);
  }
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(5, 0.5, 0.4), std('#06090a', 0.8));
    g.position.set(20, 12 + i * 1.3, 13.3);
    tv.add(g);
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
  const cassetteRest = { pos: new THREE.Vector3(-58, 1.25, 12), rot: new THREE.Euler(0, 0.32, 0) };
  cassette.position.copy(cassetteRest.pos);
  cassette.rotation.copy(cassetteRest.rot);
  scene.add(cassette);

  /* ---- monitor CRT e tastiera ---- */
  const monitor = new THREE.Group();
  monitor.position.set(52, 0, -22);
  monitor.rotation.y = -0.22;
  const mFront = shadow(new THREE.Mesh(rbox(42, 36, 14, 2), std('#C9CFCC', 0.62)));
  mFront.position.set(0, 21, 5);
  const mBack = shadow(new THREE.Mesh(rbox(32, 28, 22, 4), std('#B4BBB8', 0.65)));
  mBack.position.set(0, 21, -12);
  const mBase = shadow(new THREE.Mesh(rbox(26, 3, 22, 1), std('#B4BBB8', 0.65)));
  mBase.position.set(0, 1.5, 0);
  const mBezel = new THREE.Mesh(rbox(34, 26.5, 1, 1.4), std('#0B0F10', 0.4));
  mBezel.position.set(0, 22.5, 12.2);
  const mScreen = new THREE.Mesh(crtGlass(30.5, 23, 0.9), new THREE.MeshBasicMaterial({ color: '#06120a', toneMapped: false }));
  mScreen.position.set(0, 22.5, 12.6);
  void T.monitorScreen().then((c) => { const m = mScreen.material as THREE.MeshBasicMaterial; m.map = tex(c); m.color.set('#ffffff'); m.needsUpdate = true; });
  monitor.add(mFront, mBack, mBase, mBezel, mScreen);
  scene.add(monitor);

  const kb = new THREE.Group();
  kb.position.set(46, 0, 10);
  kb.rotation.y = -0.12;
  const kbBase = shadow(new THREE.Mesh(rbox(46, 2.4, 16, 0.8), std('#BFC6C3', 0.65)));
  kbBase.position.y = 1.2;
  kbBase.rotation.x = 0.05;
  kb.add(kbBase);
  const keyGeo = new RoundedBoxGeometry(2.5, 1.1, 2.5, 2, 0.35);
  const keys = new THREE.InstancedMesh(keyGeo, std('#E3E7E4', 0.55), 15 * 5);
  const m4 = new THREE.Matrix4();
  let k = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) {
    m4.makeTranslation(-19.6 + c * 2.8 + (r % 2) * 0.6, 2.9 + r * 0.14, -5.4 + r * 2.8);
    keys.setMatrixAt(k++, m4);
  }
  keys.castShadow = true;
  kb.add(keys);
  scene.add(kb);

  /* ---- fascicolo aperto con foto e dati ---- */
  const folderTop = new THREE.MeshStandardMaterial({ color: '#B9C4BF', roughness: 0.85 });
  const folder = shadow(new THREE.Mesh(new THREE.BoxGeometry(46, 0.6, 31.4), [std('#9DA9A4', 0.9), std('#9DA9A4', 0.9), folderTop, std('#9DA9A4', 0.9), std('#9DA9A4', 0.9), std('#9DA9A4', 0.9)]));
  void T.folderTexture().then((c) => { folderTop.map = tex(c); folderTop.color.set('#ffffff'); folderTop.needsUpdate = true; });
  folder.position.set(-14, 0.3, 24);
  folder.rotation.y = 0.08;
  scene.add(folder);

  /* ---- quaderno a spirale ---- */
  const notebook = new THREE.Group();
  notebook.position.set(28, 0, 28);
  notebook.rotation.y = -0.24;
  const fade: { value: number }[] = [];
  const nbTop = new THREE.MeshStandardMaterial({ color: '#22302B', roughness: 0.8 });
  const nbPaper = std('#E6EAE5', 0.9);
  const nbMats = [nbPaper, nbPaper, nbTop, std('#22302B', 0.8), nbPaper, nbPaper];
  nbMats.forEach((m) => fade.push(dissolvable(m)));
  void T.notebookCover().then((c) => { nbTop.map = tex(c); nbTop.color.set('#ffffff'); nbTop.needsUpdate = true; });
  const nb = shadow(new THREE.Mesh(new THREE.BoxGeometry(22, 1.5, 29.6), nbMats));
  nb.position.y = 0.75;
  notebook.add(nb);
  const ringMat = std('#AEB8B4', 0.3, 0.8);
  fade.push(dissolvable(ringMat));
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(1.1, 0.18, 6, 16), ringMat, 16);
  for (let i = 0; i < 16; i++) {
    m4.makeRotationY(Math.PI / 2).setPosition(-10.4, 1.5, -13.2 + i * 1.78);
    rings.setMatrixAt(i, m4);
  }
  notebook.add(rings);
  scene.add(notebook);

  /* ---- DVD sparsi ---- */
  const dvdArea = new THREE.Vector3(80, 0, 26);
  const layout: [number, number, number, number][] = [ // x, z, rotazione, piano della pila
    [-9, -8, 0.18, 0], [6, -11, -0.32, 0], [-3, 6, 0.42, 0], [12, 7, -0.08, 0],
    [-9, -8, 0.05, 1], [6, -11, -0.5, 1], [-3, 6, 0.6, 1],
  ];
  const caseMat = std('#0C1113', 0.4);
  const dvds = ORDER.map((p, i) => {
    const [x, z, ry, level] = layout[i];
    const coverMat = new THREE.MeshStandardMaterial({ color: '#1a2224', roughness: 0.42 });
    const spineMat = new THREE.MeshStandardMaterial({ color: '#121a1c', roughness: 0.5 });
    void T.projectCover(p).then((c) => { coverMat.map = tex(c); coverMat.color.set('#ffffff'); coverMat.needsUpdate = true; });
    void T.projectSpine(p).then((c) => { spineMat.map = tex(c); spineMat.color.set('#ffffff'); spineMat.needsUpdate = true; });
    const g = new THREE.Group();
    const body = shadow(new THREE.Mesh(new THREE.BoxGeometry(13.5, 1.4, 19), [caseMat, spineMat, coverMat, caseMat, caseMat, caseMat]));
    // pellicola trasparente sopra la copertina: dà il riflesso della plastica
    const film = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 19), new THREE.MeshStandardMaterial({ color: '#dfeef7', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.1 }));
    film.rotation.x = -Math.PI / 2; film.position.y = 0.72;
    g.add(body, film);
    const rest = { pos: new THREE.Vector3(dvdArea.x + x, 0.7 + level * 1.45, dvdArea.z + z), rot: new THREE.Euler(0, ry, 0) };
    g.position.copy(rest.pos); g.rotation.copy(rest.rot);
    scene.add(g);
    return { id: p.id, mesh: g, rest };
  });

  /* ---- muro a retino davanti alla camera della prima schermata ---- */
  const cols = mobile ? 14 : 26, rows = mobile ? 16 : 16;
  const W = 104, H = 56, bw = W / cols, bh = H / rows;
  const wallTex = tex(T.wallTexture());
  const wallMat = new THREE.MeshStandardMaterial({ color: '#0b0f10', map: wallTex, emissive: '#ffffff', emissiveMap: wallTex, emissiveIntensity: 0.9, roughness: 0.9 });
  const wallFade = dissolvable(wallMat);
  const prev = wallMat.onBeforeCompile;
  wallMat.onBeforeCompile = (s, r) => {
    prev.call(wallMat, s, r);
    s.vertexShader = 'attribute vec4 iuv;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vMapUv = uv * iuv.zw + iuv.xy;
      vEmissiveMapUv = uv * iuv.zw + iuv.xy;`);
  };
  wallMat.customProgramCacheKey = () => 'wall';
  const brick = new THREE.BoxGeometry(1, 1, 1);
  const iuv = new Float32Array(cols * rows * 4);
  const mesh = new THREE.InstancedMesh(brick, wallMat, cols * rows);
  const base: THREE.Matrix4[] = [], vel: THREE.Vector3[] = [], spin: THREE.Vector3[] = [];
  const center = new THREE.Vector3(0, 40, 176);
  let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -W / 2 + (c + 0.5) * bw, y = H / 2 - (r + 0.5) * bh;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(center.x + x, center.y + y, center.z), new THREE.Quaternion(), new THREE.Vector3(bw * 0.97, bh * 0.97, 2.4));
    base.push(m);
    mesh.setMatrixAt(n, m);
    iuv.set([c / cols, 1 - (r + 1) / rows, 1 / cols, 1 / rows], n * 4);
    // i pezzi volano verso la camera e verso l'esterno, quelli centrali per primi
    const out = new THREE.Vector3(x, y, 0).normalize();
    vel.push(new THREE.Vector3(out.x * (30 + Math.random() * 50), out.y * (24 + Math.random() * 40) + 10, 40 + Math.random() * 90));
    spin.push(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(9));
    n++;
  }
  brick.setAttribute('iuv', new THREE.InstancedBufferAttribute(iuv, 4));
  scene.add(mesh);

  const anchors = {
    wall: center.clone(),
    folder: folder.position.clone(),
    notebook: notebook.position.clone(),
    tv: new THREE.Vector3(-53.5, 31, -11),
    vcr: new THREE.Vector3(-50, 5, -5),
    dvds: dvdArea.clone(),
    monitor: new THREE.Vector3(52, 22, -10),
    desk: new THREE.Vector3(0, 0, 0),
  };

  return {
    scene, key,
    tv: { group: tv, screen, screenTex, painter, glow },
    vcr: { group: vcr, led: ledMat, display: displayMat, flap, slot: new THREE.Vector3(-56, 6, -4.5) },
    cassette, cassetteRest, monitor, folder,
    notebook: { group: notebook, fade },
    dvds, dvdArea,
    wall: { mesh, base, vel, spin, fade: wallFade },
    anchors,
  };
}
