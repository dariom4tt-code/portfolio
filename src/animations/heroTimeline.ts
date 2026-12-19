import { gsap, ScrollTrigger, MQ } from '../lib/gsap';
import { seg } from '../scenes/layout';

export interface HeroRefs {
  section: HTMLElement;
  pin: HTMLElement;
  copy: HTMLElement;
  rig: HTMLElement;
  dvd: HTMLElement;
  bar: HTMLElement;
  progress: HTMLElement;
  next: HTMLElement;
  nextCard: HTMLElement;
  nextImg: HTMLElement;
}

interface Params {
  rot: { y: number; x: number; z: number };
  open: number;      // gradi di apertura dell'anta
  disc: { x: number; y: number; z: number }; // multipli di larghezza/altezza della custodia
  maxScale: number;
  fitW: number;      // quota di viewport occupata dalla custodia aperta
  fitH: number;
}

const DESKTOP: Params = {
  rot: { y: 26, x: 8, z: -3 }, open: -166, disc: { x: 0.5, y: -0.16, z: 140 }, maxScale: 1.3, fitW: 0.8, fitH: 0.74,
};
const MOBILE: Params = {
  rot: { y: 14, x: 5, z: -2 }, open: -170, disc: { x: -0.1, y: -0.6, z: 60 }, maxScale: 1.25, fitW: 0.9, fitH: 0.5,
};

/**
 * Timeline unica legata allo scroll (scrub): funziona anche scorrendo all'indietro.
 * Etichette: turn → open → disc → next. Nessun setState di React: GSAP scrive direttamente sugli stili.
 * Restituisce la funzione per "Apri il DVD" (scorre fino al disco estratto).
 */
export function createHeroTimeline(r: HeroRefs): { playToDisc: () => void } {
  const api = { playToDisc: () => {} };
  const mm = gsap.matchMedia();

  mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
    const P = ctx.conditions?.desktop ? DESKTOP : MOBILE;
    const front = r.dvd.querySelector<HTMLElement>('.dvd__front')!;
    const disc = r.dvd.querySelector<HTMLElement>('.dvd__disc')!;
    const sheen = r.dvd.querySelector<HTMLElement>('.dvd__sheen')!;

    // geometria letta dal layout (non dalle trasformazioni) e ricalcolata a ogni refresh
    const w = () => r.dvd.offsetWidth;
    const h = () => r.dvd.offsetHeight;
    const scale = () => Math.min(
      P.maxScale,
      (r.pin.clientWidth * P.fitW) / (2 * w()),
      (r.pin.clientHeight * P.fitH) / h(),
    );
    const dx = () => r.pin.clientWidth / 2 - (r.rig.offsetLeft + r.rig.offsetWidth / 2);
    const dy = () => r.pin.clientHeight / 2 - (r.rig.offsetTop + r.rig.offsetHeight / 2) + (ctx.conditions?.mobile ? h() * 0.18 : 0);

    gsap.set(r.dvd, { rotationY: P.rot.y, rotationX: P.rot.x, rotationZ: P.rot.z });
    // il disco resta nascosto ad anta chiusa: evita errori di ordinamento 3D attraverso la plastica
    gsap.set(disc, { visibility: 'hidden' });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        start: () => seg('top').start,
        end: () => seg('top').end,
        scrub: 0.7,
        invalidateOnRefresh: true,
      },
    });

    // 1 · la custodia ruota verso la camera e arriva al centro
    tl.addLabel('turn', 0)
      .to(r.copy, { autoAlpha: 0, y: -40, duration: 1.4, ease: 'power1.in' }, 0.2)
      .to(r.dvd, { rotationY: 0, rotationX: 0, rotationZ: 0, duration: 3, ease: 'power2.inOut' }, 0)
      .to(r.rig, { x: dx, y: dy, scale, duration: 3, ease: 'power2.inOut' }, 0)
      .fromTo(sheen, { xPercent: -130 }, { xPercent: 130, duration: 5, ease: 'power1.inOut' }, 0.4)
      .fromTo(r.progress, { scaleX: 0 }, { scaleX: 1, duration: 7.5 }, 0)

    // 2 · l'anta si apre intorno alla cerniera; la coppia aperta resta centrata
      .addLabel('open', 3)
      .to(front, { rotationY: P.open, duration: 2.5, ease: 'power2.inOut' }, 'open')
      .set(disc, { visibility: 'visible' }, 'open+=0.35')
      .to(r.rig, { x: () => dx() + (w() * scale()) / 2, duration: 2.5, ease: 'power2.inOut' }, 'open')

    // 3 · il disco esce dal vassoio
      .addLabel('disc', 5.4)
      .to(disc, {
        x: () => P.disc.x * w(), y: () => P.disc.y * h(), z: P.disc.z, rotation: 420,
        duration: 2.1, ease: 'power2.out',
      }, 'disc')

    // 4 · il disco diventa la finestra sul primo progetto
      .addLabel('next', 7.5)
      .to(r.bar, { autoAlpha: 0, duration: 0.5 }, 'next')
      .to(disc, { rotation: 600, duration: 1.6 }, 'next')
      .to(r.rig, { y: () => dy() + 30, duration: 1.6, ease: 'power1.in' }, 'next')
      .set(r.next, { autoAlpha: 1 }, 'next')
      .fromTo(r.next, { '--grow': 0 }, { '--grow': 1, duration: 1.5, ease: 'power2.in' }, 'next+=0.05')
      .fromTo(r.nextImg, { scale: 1.18 }, { scale: 1, duration: 2.3, ease: 'power2.out' }, 'next+=0.2')
      .fromTo(r.nextCard, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power2.out' }, 'next+=1.4')
      .to({}, { duration: 0.3 });

    // centro e raggio iniziale della finestra circolare = disco estratto (misurato a timeline ferma su "next")
    const measure = () => {
      const keep = tl.progress();
      tl.progress(tl.labels.next / tl.duration());
      const d = disc.getBoundingClientRect();
      const p = r.pin.getBoundingClientRect();
      tl.progress(keep);
      r.next.style.setProperty('--cx', `${d.left + d.width / 2 - p.left}px`);
      r.next.style.setProperty('--cy', `${d.top + d.height / 2 - p.top}px`);
      r.next.style.setProperty('--r0', `${d.width / 2}px`);
      r.next.style.setProperty('--rmax', `${Math.hypot(p.width, p.height)}px`);
    };
    ScrollTrigger.addEventListener('refresh', measure);
    measure();

    api.playToDisc = () => {
      const st = tl.scrollTrigger!;
      const at = st.start + (st.end - st.start) * ((tl.labels.disc + 2.1) / tl.duration());
      const html = document.documentElement;
      html.style.scrollBehavior = 'auto';
      gsap.to(window, {
        scrollTo: { y: at, autoKill: true }, duration: 2.4, ease: 'power1.inOut',
        onComplete: () => { html.style.scrollBehavior = ''; },
        onInterrupt: () => { html.style.scrollBehavior = ''; },
      });
    };

    return () => {
      ScrollTrigger.removeEventListener('refresh', measure);
      api.playToDisc = () => {};
    };
  });

  return api;
}
