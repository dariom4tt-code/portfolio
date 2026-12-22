/*
 * Custodie DVD sulla scrivania: disposizione e percorsi, senza motore fisico.
 * Le custodie sono scatole rigide (13,5 × 1,4 × 19). Alcune stanno sul piano; tre sono appoggiate con un'estremità
 * sul piano e l'altra sul bordo di una custodia sotto (inclinazione calcolata, non disegnata a mano).
 * Percorso di una custodia scelta (t da 0 a 1, sempre lo stesso all'andata e al ritorno):
 *   1. se ne ha una sopra, si sfila in avanti nel suo piano (quella sopra si abbassa sul piano man mano)
 *   2. sale in verticale oltre l'altezza di tutte le altre
 *   3. vola verso la camera ruotando, fino alla posizione di lettura
 * Una sola custodia alla volta è fuori posto: prima rientra quella scelta prima, poi esce la nuova.
 * Disposizione e percorsi sono verificati senza compenetrazioni (scatole orientate, separazione per assi).
 */
import * as THREE from 'three';

export const DVD = { w: 13.5, t: 1.4, l: 19 } as const;
const HX = DVD.w / 2, HY = DVD.t / 2, HZ = DVD.l / 2;
/** distanza di sicurezza dell'appoggio e rampa sul bordo (la custodia sopra si alza prima che l'altra arrivi) */
const EPS = 0.1, RAMP = 1.6;

interface Spec { x: number; z: number; ry: number; on?: string; side?: 1 | -1; slide?: [number, number] }
/** coordinate locali all'area dei DVD (mondo = area + locale) */
export const LAYOUT: Record<string, Spec> = {
  viva: { x: -23.87, z: -10.11, ry: -0.080, on: 'vesu', side: 1 },
  vesu: { x: -26.59, z: 4.41, ry: -0.070, slide: [-0.01, 6.00] },
  'casa-vico': { x: -9.16, z: -10.06, ry: -0.078, on: 'kpart', side: 1 },
  kpart: { x: -10.59, z: 4.71, ry: -0.058, slide: [0.61, 6.00] },
  puok: { x: 7.15, z: -10.00, ry: -0.084, on: 'origini', side: 1 },
  origini: { x: 4.29, z: 4.79, ry: -0.037, slide: [-0.22, 6.00] },
  aegis: { x: 20.64, z: 2.68, ry: -0.300 },
};

/** tratti del percorso */
const SLIDE_END = 0.3, LIFT = 0.22;
const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface Pose { pos: THREE.Vector3; quat: THREE.Quaternion }

export class DvdPile {
  readonly ids: string[];
  private spec: Spec[];
  private topOf = new Map<number, number>();
  private supportOf = new Map<number, number>();
  readonly area: THREE.Vector3;
  private ysafe = 0;
  private _q = new THREE.Quaternion();
  private _e = new THREE.Euler();

  constructor(ids: string[], area: THREE.Vector3) {
    this.ids = ids; this.area = area;
    this.spec = ids.map((id) => LAYOUT[id] ?? { x: 0, z: 0, ry: 0 });
    this.spec.forEach((s, k) => {
      if (s.on) { const j = ids.indexOf(s.on); if (j >= 0) { this.topOf.set(j, k); this.supportOf.set(k, j); } }
    });
    // quota di sicurezza: sopra il punto più alto di tutte le custodie ferme
    let top = 0;
    const c = new THREE.Vector3();
    ids.forEach((_, k) => {
      const p = this.rest(k);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        c.set(sx * HX, sy * HY, sz * HZ).applyQuaternion(p.quat).add(p.pos);
        top = Math.max(top, c.y);
      }
    });
    this.ysafe = top + HY + 0.7;
  }

  hasTop(k: number) { return this.topOf.has(k); }
  /** custodia su cui è appoggiata la k */
  support(k: number) { return this.supportOf.get(k); }
  /** quanto è sfilata la custodia k (0 → 1) quando il suo percorso è a t */
  slideAt(k: number, t: number) { return this.topOf.has(k) ? sm(0, 1, t / SLIDE_END) : 0; }

  /** posizione (x, z, ry) della custodia di sotto, sfilata di f */
  private under(j: number, f: number): [number, number, number] {
    const s = this.spec[j], d = s.slide ?? [0, 0];
    return [s.x + d[0] * f, s.z + d[1] * f, s.ry];
  }

  /** inclinazione della custodia k appoggiata sulla custodia j (posizione x, z, ry della j) */
  private tilt(k: number, L: [number, number, number]) {
    const s = this.spec[k], side = s.side ?? 1;
    const c = Math.cos(s.ry), sn = Math.sin(s.ry);
    const lc = Math.cos(L[2]), ls = Math.sin(L[2]);
    let best = 0;
    for (let i = 0; i <= 24; i++) for (let jj = 0; jj <= 48; jj++) {
      const u = -HX + (2 * HX * i) / 24, v = -HZ + (2 * HZ * jj) / 48;
      // punto del fondo (piatto) nel mondo locale dell'area: rotazione Y come three.js
      const px = s.x + u * c + v * sn, pz = s.z - u * sn + v * c;
      // nel riferimento della custodia di sotto
      const dx = px - L[0], dz = pz - L[1];
      const qx = dx * lc - dz * ls, qz = dx * ls + dz * lc;
      const ox = Math.max(Math.abs(qx) - HX, 0), oz = Math.max(Math.abs(qz) - HZ, 0);
      const d = Math.hypot(ox, oz);
      const h = d <= 0 ? DVD.t : DVD.t * Math.max(0, 1 - d / RAMP);
      if (h <= 0) continue;
      const dist = side > 0 ? v + HZ : HZ - v;
      if (dist < 0.5) continue;
      best = Math.max(best, (h + EPS) / dist);
    }
    return Math.atan(best);
  }

  /** posa ferma della custodia k; slide: quanto è sfilata la sua di sotto */
  rest(k: number, slide = 0, out: Pose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() }): Pose {
    const s = this.spec[k];
    const j = this.supportOf.get(k);
    if (j === undefined) {
      out.pos.set(this.area.x + s.x, this.area.y + HY, this.area.z + s.z);
      out.quat.setFromEuler(this._e.set(0, s.ry, 0));
      return out;
    }
    // appoggiata: ruota intorno al bordo opposto, che resta sul piano
    const side = s.side ?? 1, a = this.tilt(k, this.under(j, slide));
    const zp = -HZ * side;
    const qy = new THREE.Quaternion().setFromEuler(this._e.set(0, s.ry, 0));
    const qx = this._q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -a * side);
    out.quat.copy(qy).multiply(qx);
    const pivLocal = new THREE.Vector3(0, -HY, zp);
    const pivWorld = new THREE.Vector3(0, 0, zp).applyQuaternion(qy).add(new THREE.Vector3(this.area.x + s.x, this.area.y, this.area.z + s.z));
    out.pos.copy(pivWorld).sub(pivLocal.applyQuaternion(out.quat));
    return out;
  }

  /** posa della custodia k lungo il suo percorso (t 0 → 1) verso la posa di lettura */
  path(k: number, t: number, present: Pose, out: Pose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() }): Pose {
    const s = this.spec[k], has = this.topOf.has(k);
    const a1 = has ? SLIDE_END : 0;
    if (has && t < a1) {
      const [x, z, ry] = this.under(k, this.slideAt(k, t));
      out.pos.set(this.area.x + x, this.area.y + HY, this.area.z + z);
      out.quat.setFromEuler(this._e.set(0, ry, 0));
      return out;
    }
    const start = this.rest(k, 0);
    if (has) { const [x, z] = this.under(k, 1); start.pos.set(this.area.x + x, this.area.y + HY, this.area.z + z); }
    const b1 = a1 + LIFT;
    if (t < b1) {
      const u = sm(0, 1, (t - a1) / LIFT);
      out.pos.copy(start.pos); out.pos.y += (this.area.y + this.ysafe - start.pos.y) * u;
      out.quat.copy(start.quat);
      return out;
    }
    const u = (t - b1) / (1 - b1), e = sm(0, 1, u);
    const A = start.pos.clone(); A.y = this.area.y + this.ysafe;
    out.pos.copy(A).lerp(present.pos, e); out.pos.y += 1.2 * Math.sin(Math.PI * u);
    out.quat.copy(start.quat).slerp(present.quat, sm(0.05, 0.85, u));
    void s;
    return out;
  }

  /** posa di lettura: davanti alla pila, rivolta verso la camera (dir: dalla custodia alla camera) */
  presentPose(dir: THREE.Vector3, out: Pose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() }): Pose {
    out.pos.copy(this.area).add(PRESENT);
    const y = dir.clone().normalize();
    const zneg = new THREE.Vector3(0, 1, 0).addScaledVector(y, -y.y).normalize();
    const z = zneg.negate(), x = new THREE.Vector3().crossVectors(y, z);
    out.quat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    return out;
  }
}

/** posizione di lettura rispetto all'area dei DVD */
export const PRESENT = new THREE.Vector3(1, 12.5, 9);
export const DVD_HALF = new THREE.Vector3(HX, HY, HZ);
