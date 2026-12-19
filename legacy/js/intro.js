/* Intro WebGL: il ritratto si scompone, sul muro appare la sagoma del DVD, il muro esplode.
   Tutto è una funzione pura dell'avanzamento dello scroll (HERO.p): si può andare avanti e indietro. */
import * as THREE from './vendor/three.module.min.js';
const HERO = window.HERO, canvas = document.getElementById('gl');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!HERO || !canvas || reduce) { throw new Error('intro non attiva'); }

const cl = x => Math.min(1, Math.max(0, x));
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const PAL = ['vec3(.039,.051,.055)', 'vec3(.118,.227,.141)', 'vec3(.655,.910,.631)', 'vec3(.949,.961,.953)'];

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
} catch (e) { throw e; }
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
scene.add(new THREE.AmbientLight(0xffffff, 0.62));
const sun = new THREE.DirectionalLight(0xffffff, 0.95); sun.position.set(-.6, .8, 1); scene.add(sun);
const camera = new THREE.PerspectiveCamera(35, 1, 10, 6000);

const tex = new THREE.TextureLoader().load('img/foto-cover.png', () => draw());
tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace;

let W = 0, H = 0, RT, post, postScene, postCam, cells, tiles, meshC, meshT;
const dummy = new THREE.Object3D(), col = new THREE.Color();

function build() {
  W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
  seed = 11;
  const SC = 3; // un pixel dell'immagine = 3 px dello schermo
  renderer.setSize(W, H, false);
  if (RT) RT.dispose();
  RT = new THREE.WebGLRenderTarget(Math.ceil(W / SC), Math.ceil(H / SC), { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
  camera.aspect = W / H; camera.fov = 35;
  const D = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.position.set(0, 0, D); camera.lookAt(0, 0, 0); camera.far = D * 4; camera.updateProjectionMatrix();

  // pannello finale con dither a 4 colori
  postScene = new THREE.Scene(); postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  post = new THREE.ShaderMaterial({
    uniforms: { tex: { value: RT.texture }, res: { value: new THREE.Vector2(RT.width, RT.height) } },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float; precision highp int; uniform sampler2D tex; uniform vec2 res; varying vec2 vUv;
      float bayer(vec2 p){int x=int(mod(p.x,4.));int y=int(mod(p.y,4.));
        int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return float(m[y*4+x])/16.;}
      void main(){
        vec4 c=texture2D(tex,vUv); if(c.a<.5){discard;}
        vec3 rgb=c.rgb/max(c.a,.001);
        float l=dot(rgb,vec3(.299,.587,.114)); l+=(bayer(floor(vUv*res))-.5)*.2;
        vec3 o=${PAL[0]}; if(l>.11)o=${PAL[1]}; if(l>.30)o=${PAL[2]}; if(l>.72)o=${PAL[3]};
        gl_FragColor=vec4(o,1.);}`,
    depthTest: false, depthWrite: false
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

  // --- muro a celle ---
  const cs = W > 820 ? 58 : 46, cols = Math.max(4, Math.round(W / cs)), rows = Math.max(6, Math.round(H / cs));
  const cw = W / cols, ch = H / rows, R = HERO.rect || { x: W * .55, y: H * .2, w: Math.min(W * .3, 380), h: Math.min(W * .3, 380) * 190 / 135 };
  const rcx = R.x + R.w / 2, rcy = R.y + R.h / 2, maxd = Math.hypot(W, H) / 2;
  cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const px = (c + .5) * cw, py = (r + .5) * ch;
    const ins = px > R.x && px < R.x + R.w && py > R.y && py < R.y + R.h;
    const edge = ins && (px - R.x < cw || R.x + R.w - px < cw || py - R.y < ch || R.y + R.h - py < ch);
    const d = Math.hypot(px - rcx, py - rcy);
    cells.push({ x: px - W / 2, y: H / 2 - py, ins, edge, d: d / maxd, rx: rnd(), ry: rnd(), rz: rnd(), rv: rnd(), rw: rnd(), tone: .085 + rnd() * .07, cw, ch });
  }
  if (meshC) { scene.remove(meshC); meshC.geometry.dispose(); meshC.dispose(); }
  meshC = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), cells.length);
  meshC.instanceMatrix.setUsage(THREE.DynamicDrawUsage); meshC.frustumCulled = false; scene.add(meshC);

  // --- ritratto a tessere ---
  const ph = H * .8, pw = ph * 768 / 1200, tx = W > 820 ? 26 : 16, ty = Math.round(tx * 1200 / 768);
  const tw = pw / tx, th = ph / ty; tiles = [];
  for (let j = 0; j < ty; j++) for (let i = 0; i < tx; i++) {
    tiles.push({ x: -pw / 2 + (i + .5) * tw, y: ph / 2 - (j + .5) * th - H * .02, w: tw, h: th, i, j, y01: j / ty, rx: rnd(), ry: rnd(), rz: rnd(), rv: rnd(), rw: rnd() });
  }
  if (meshT) { scene.remove(meshT); meshT.geometry.dispose(); meshT.material.dispose(); }
  const g = new THREE.PlaneGeometry(1, 1);
  const iUv = new Float32Array(tiles.length * 4);
  tiles.forEach((t, k) => { iUv.set([t.i / tx, 1 - (t.j + 1) / ty, 1 / tx, 1 / ty], k * 4); });
  g.setAttribute('iUv', new THREE.InstancedBufferAttribute(iUv, 4));
  meshT = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    uniforms: { map: { value: tex } }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 iUv; varying vec2 vUv; void main(){vUv=iUv.xy+uv*iUv.zw;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){gl_FragColor=vec4(texture2D(map,vUv).rgb*1.12,1.);}'
  }), tiles.length);
  meshT.instanceMatrix.setUsage(THREE.DynamicDrawUsage); meshT.frustumCulled = false; scene.add(meshT);
}

function draw() {
  if (!meshC) return;
  const p = HERO.p;
  const dis = cl((p - .08) / .22), sil = cl((p - .26) / .10), ex1 = cl((p - .36) / .16), ex2 = cl((p - .50) / .14);
  canvas.style.visibility = p > .66 ? 'hidden' : 'visible';
  if (p > .66) return;
  // celle del muro
  cells.forEach((c, k) => {
    let t = 0;
    if (c.ins) { const dl = c.d * 1.6; t = cl((ex1 - dl * .55) / (1 - dl * .55 > .2 ? 1 - dl * .55 : .2)); }
    else { const dl = c.d * .7; t = cl((ex2 - dl * .6) / .6); }
    t = cl(t * 1.0);
    let x = c.x, y = c.y, z = -10, rx = 0, ry = 0, rz = 0, s = 1;
    if (!t && sil > 0 && (c.edge || c.ins)) { rz = Math.sin(k * 12.9) * .03 * sil; z = -10 + sil * (c.edge ? 6 : 0); }
    if (t > 0) {
      const ang = Math.atan2(c.y - (H / 2 - (HERO.rect ? HERO.rect.y + HERO.rect.h / 2 : H / 2)), c.x - (HERO.rect ? HERO.rect.x + HERO.rect.w / 2 - W / 2 : 0));
      const sp = c.ins ? 260 + c.rv * 520 : 160 + c.rv * 420;
      x += Math.cos(ang + (c.rx - .5)) * sp * t; y += Math.sin(ang + (c.ry - .5)) * sp * t - 520 * t * t;
      z += (c.ins ? 500 + c.rw * 900 : 120 + c.rw * 300) * t;
      rx = c.rx * 9 * t; ry = c.ry * 9 * t; rz = c.rz * 9 * t;
      s = t > .8 ? 1 - (t - .8) / .2 : 1;
    }
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(c.cw * .96 * s, c.ch * .96 * s, 20 * s + .01); dummy.updateMatrix(); meshC.setMatrixAt(k, dummy.matrix);
    const glow = c.edge ? sil : c.ins ? sil * .25 : 0;
    const base = c.tone;
    col.setRGB(base + glow * (.62 - base) * 1.9, base + glow * (.9 - base) * 1.9, base + glow * (.6 - base) * 1.9);
    meshC.setColorAt(k, col);
  });
  meshC.instanceMatrix.needsUpdate = true; if (meshC.instanceColor) meshC.instanceColor.needsUpdate = true;
  // tessere del ritratto
  tiles.forEach((q, k) => {
    const dl = q.rx * .45 + (1 - q.y01) * .25, t = cl((dis - dl) / .35);
    let x = q.x, y = q.y, z = 2, rx = 0, ry = 0, rz = 0, s = 1;
    if (t > 0) {
      x += (q.rv - .25) * 620 * t; y += (80 + q.rw * 380) * t - 140 * t * t; z += 380 * t * q.ry;
      rx = q.rx * 6 * t; ry = q.ry * 6 * t; rz = (q.rz - .5) * 8 * t; s = t > .75 ? 1 - (t - .75) / .25 : 1;
    }
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(q.w * 1.01 * s, q.h * 1.01 * s, 1); dummy.updateMatrix(); meshT.setMatrixAt(k, dummy.matrix);
  });
  meshT.instanceMatrix.needsUpdate = true;
  renderer.setRenderTarget(RT); renderer.clear(); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(postScene, postCam);
}

build();
HERO.render = draw; HERO.rebuild = () => { build(); draw(); }; HERO.gl = true;
addEventListener('resize', () => { build(); draw(); });
document.dispatchEvent(new Event('hero:gl'));
draw();
