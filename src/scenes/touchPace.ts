import { gsap } from '../lib/gsap';
import { stage } from './layout';

/*
 * Scroll con il dito (telefono e tablet, senza movimento ridotto). Lo scorrimento nativo non si può rallentare né
 * fermare: qui il trascinamento verticale della pagina lo guida il sito.
 *  - DRAG: la pagina si sposta un po' meno del dito, così le scene scorrono più lente;
 *  - inerzia: lasciando il dito la pagina prosegue e rallenta (come la nativa, ma più corta: TAU, al massimo CAP
 *    schermate);
 *  - un gesto (trascinamento e inerzia insieme) non supera mai l'inizio del capitolo successivo a quello da cui è
 *    partito (stops): una scrollata forte si ferma lì, e per proseguire serve un nuovo gesto;
 *  - un nuovo tocco ferma l'inerzia, come sempre.
 * Restano nativi: due dita (zoom), pagina ingrandita, gesti orizzontali, finestre aperte, menu, campi di testo.
 * Mouse, rotella e tastiera non cambiano.
 */
const DRAG = 0.72;
const TAU = 230; // ms: quanto dura l'inerzia rispetto alla velocità di rilascio
const CAP = 1.1; // schermate: la scrollata più forte

/** primo fermo oltre y nella direzione dir (±1); senza fermi, il bordo della pagina */
function limitFrom(y: number, dir: number) {
  const st = stops();
  const n = dir > 0 ? st.find((v) => v > y + 2) : [...st].reverse().find((v) => v < y - 2);
  return n ?? (dir > 0 ? Infinity : -Infinity);
}

/** inizio di ogni capitolo (e di ogni progetto in evidenza): dove l'inerzia si ferma */
export function stops(): number[] {
  const out: number[] = [];
  stage.segs.forEach((s, i) => { if (i > 0) out.push(s.start); });
  const m = stage.byId.darioflix?.marks;
  if (m) for (let k = 1; m[`a${k}`] !== undefined; k++) out.push(m[`a${k}`]);
  return [...new Set(out.map(Math.round))].sort((a, b) => a - b);
}

const maxY = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
const clamp = (y: number) => Math.min(maxY(), Math.max(0, y));

export function installTouchPace() {
  if (typeof window === 'undefined' || !matchMedia('(pointer: coarse)').matches) return () => {};
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let mode: 'off' | 'wait' | 'v' | 'h' = 'off';
  let x0 = 0, y0 = 0, s0 = 0;
  let samples: { t: number; y: number }[] = [];
  let glide: gsap.core.Tween | null = null;

  const skip = (e: TouchEvent) =>
    e.touches.length !== 1 || reduced.matches || root.classList.contains('is-locked') || root.classList.contains('menu-open') ||
    (window.visualViewport?.scale ?? 1) > 1.01 ||
    !!(e.target as Element | null)?.closest?.('dialog, .menu, input, textarea, select, [data-touch-native]');

  /*
   * Il gesto si ascolta anche sull'elemento toccato: se durante il gesto la scena lo sostituisce (la TV passa da un
   * trailer all'altro), gli eventi restano su quell'elemento staccato e al documento non arriverebbero più.
   */
  let target: EventTarget | null = null;
  const seen = new WeakSet<Event>();
  const detach = () => {
    if (!target) return;
    target.removeEventListener('touchmove', onMove as EventListener);
    target.removeEventListener('touchend', onEnd as EventListener);
    target.removeEventListener('touchcancel', onEnd as EventListener);
    target = null;
  };
  const onStart = (e: TouchEvent) => {
    // un tocco ferma l'inerzia (anche quella di un viaggio del menu: la pagina resta dove si è)
    if (glide) { glide.kill(); glide = null; }
    detach();
    if (skip(e)) { mode = 'off'; return; }
    target = e.target;
    target?.addEventListener('touchmove', onMove as EventListener, { passive: false });
    target?.addEventListener('touchend', onEnd as EventListener, { passive: true });
    target?.addEventListener('touchcancel', onEnd as EventListener, { passive: true });
    const t = e.touches[0];
    x0 = t.clientX; y0 = t.clientY; s0 = scrollY; mode = 'wait';
    samples = [{ t: e.timeStamp, y: scrollY }];
  };
  function onMove(e: TouchEvent) {
    if (seen.has(e)) return;
    seen.add(e);
    if (mode === 'off' || mode === 'h') return;
    if (e.touches.length !== 1 || !e.cancelable) { mode = 'off'; return; } // secondo dito: zoom nativo
    const t = e.touches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    if (mode === 'wait') {
      // finché il gesto non ha una direzione la pagina resta ferma (lo scroll nativo non deve partire)
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) { e.preventDefault(); return; }
      mode = Math.abs(dy) >= Math.abs(dx) ? 'v' : 'h';
      if (mode === 'h') return;
    }
    e.preventDefault();
    let y = s0 - (t.clientY - y0) * DRAG;
    y = y > s0 ? Math.min(y, limitFrom(s0, 1)) : Math.max(y, limitFrom(s0, -1));
    window.scrollTo(0, clamp(y));
    samples.push({ t: e.timeStamp, y: scrollY });
    if (samples.length > 12) samples.shift();
  }
  function onEnd(e: TouchEvent) {
    if (seen.has(e)) return;
    seen.add(e);
    detach();
    if (mode !== 'v') { mode = 'off'; return; }
    mode = 'off';
    // velocità degli ultimi 90 ms; dito fermo prima di lasciare: nessuna inerzia
    const now = e.timeStamp, last = samples[samples.length - 1];
    const recent = samples.filter((s) => now - s.t < 90);
    if (!last || now - last.t > 60 || recent.length < 2) return;
    const a = recent[0], b = recent[recent.length - 1];
    const v = (b.y - a.y) / Math.max(8, b.t - a.t); // px/ms, segno = direzione
    if (Math.abs(v) < 0.05) return;
    const from = scrollY;
    let to = from + Math.sign(v) * Math.min(Math.abs(v) * TAU, CAP * innerHeight);
    // il fermo vale dal punto in cui il gesto è cominciato
    to = clamp(v > 0 ? Math.min(to, limitFrom(s0, 1)) : Math.max(to, limitFrom(s0, -1)));
    const d = Math.abs(to - from);
    if (d < 2) return;
    // power3.out parte a 3·d/T: la durata riprende la velocità del dito, senza strappi
    const dur = Math.min(1.4, Math.max(0.3, (3 * d) / Math.abs(v) / 1000));
    glide = gsap.to(window, { scrollTo: { y: to, autoKill: false }, duration: dur, ease: 'power3.out', onComplete: () => { glide = null; } });
  }

  document.addEventListener('touchstart', onStart, { passive: true });
  document.addEventListener('touchmove', onMove, { passive: false });
  document.addEventListener('touchend', onEnd, { passive: true });
  document.addEventListener('touchcancel', onEnd, { passive: true });
  root.classList.add('touch-pace');
  return () => {
    glide?.kill();
    detach();
    document.removeEventListener('touchstart', onStart);
    document.removeEventListener('touchmove', onMove);
    document.removeEventListener('touchend', onEnd);
    document.removeEventListener('touchcancel', onEnd);
    root.classList.remove('touch-pace');
  };
}
