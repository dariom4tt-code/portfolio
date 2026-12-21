import { HERO_T } from './heroTiming';
import { gsap, ScrollTrigger, MQ } from '../lib/gsap';
import { seg } from '../scenes/layout';

export interface HeroRefs {
  section: HTMLElement;
  pin: HTMLElement;
  copy: HTMLElement;
  rig: HTMLElement;
  magnet: HTMLElement;
  dvd: HTMLElement;
  bar: HTMLElement;
  progress: HTMLElement;
  /** telefono: indice HTML della custodia aperta */
  index?: HTMLElement;
  /** custodia aperta o chiusa (per "Apri il DVD" / "Chiudi DVD") */
  onOpen?: (open: boolean) => void;
}

interface Params {
  rot: { y: number; x: number; z: number };
  open: number;      // gradi di apertura dell'anta
  maxScale: number;
  fitW: number;      // quota di viewport occupata dalla custodia aperta
  fitH: number;
}

const DESKTOP: Params = { rot: { y: 26, x: 8, z: -3 }, open: -166, maxScale: 1.3, fitW: 0.8, fitH: 0.74 };
const MOBILE: Params = { rot: { y: 14, x: 5, z: -2 }, open: -170, maxScale: 2.4, fitW: 0.88, fitH: 0.56 };

/**
 * Timeline unica legata allo scroll (scrub): funziona anche scorrendo all'indietro.
 * Etichette: turn → open → hold. Aperta la custodia, l'indice è cliccabile; continuando a scorrere
 * la custodia viene verso la camera, il muro esplode e si arriva su "Chi sono".
 * Restituisce "Apri il DVD" (scorre fino alla custodia aperta) e "Chiudi DVD" (torna alla custodia chiusa).
 *
 * Telefono: titolo, ruolo e pulsanti in alto, senza custodia. Al primo scorrimento entra dal basso il bordo della
 * custodia, opaca, con il centro ancora fuori campo; subito dopo il testo sale e si dissolve verso l'alto; poi la
 * custodia sale nello spazio liberato, si centra e si apre. Nessuna scritta attraversa la copertina.
 * Aperta, sta sopra l'indice HTML (voci grandi); "Apri il DVD" porta subito alla custodia aperta.
 */
export function createHeroTimeline(r: HeroRefs): { playToOpen: () => void; close: () => void } {
  const api = { playToOpen: () => {}, close: () => {} };
  const mm = gsap.matchMedia();

  mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
    const P = ctx.conditions?.desktop ? DESKTOP : MOBILE;
    const mobile = !!ctx.conditions?.mobile;
    // telefono: dove finisce il testo (la custodia chiusa si centra nello spazio sotto) e quanto è alto l'indice
    const measure = () => {
      if (!mobile) return;
      r.pin.style.setProperty('--copyb', `${Math.round(r.copy.offsetTop + r.copy.offsetHeight)}px`);
      // testo molto ingrandito: se titolo e pulsanti non entrano sopra la barra, l'apertura diventa una pagina normale
      // (si misura sempre nella disposizione normale)
      const html = document.documentElement;
      html.classList.remove('hero-tall');
      const need = r.copy.offsetTop + r.copy.offsetHeight + r.bar.offsetHeight + 8;
      html.classList.toggle('hero-tall', need > r.pin.clientHeight);
    };
    measure();
    if (mobile) ScrollTrigger.addEventListener('refreshInit', measure);
    const idxH = () => (mobile && r.index ? r.index.offsetHeight + 12 : 0);
    const front = r.dvd.querySelector<HTMLElement>('.dvd__front')!;
    const disc = r.dvd.querySelector<HTMLElement>('.dvd__disc')!;
    const sheen = r.dvd.querySelector<HTMLElement>('.dvd__sheen')!;
    const links = Array.from(r.dvd.querySelectorAll<HTMLAnchorElement>('[data-liner]'));

    const w = () => r.dvd.offsetWidth;
    const h = () => r.dvd.offsetHeight;
    // telefono: la custodia aperta sta tra l'intestazione e l'indice, larga quasi quanto lo schermo
    const room = () => r.pin.clientHeight - 64 - 60 - idxH() - 20;
    const scale = () => Math.min(P.maxScale, (r.pin.clientWidth * P.fitW) / (2 * w()), mobile ? room() / h() : (r.pin.clientHeight * P.fitH) / h());
    const dx = () => r.pin.clientWidth / 2 - (r.rig.offsetLeft + r.rig.offsetWidth / 2);
    const dy = () => (mobile ? 64 + 10 + room() / 2 : r.pin.clientHeight / 2) - (r.rig.offsetTop + r.rig.offsetHeight / 2);

    gsap.set(r.dvd, { rotationY: P.rot.y, rotationX: P.rot.x, rotationZ: P.rot.z });
    // telefono: a riposo la custodia è appena sotto il bordo inferiore (niente miniatura sotto i pulsanti)
    const baseCy = () => r.rig.offsetTop + r.rig.offsetHeight / 2;
    const s0 = () => scale() * 0.82;
    const yOff = () => r.pin.clientHeight + 8 + (s0() * h()) / 2 - baseCy();
    // primo gesto: entra solo il bordo superiore, il centro della custodia resta fuori campo
    const yEdge = () => yOff() - (s0() * h()) / 2;
    if (mobile) gsap.set(r.rig, { x: dx, y: yOff, scale: s0 });
    gsap.set(disc, { visibility: 'hidden' });

    // indice attivo solo ad anta aperta
    let wasOpen: boolean | null = null;
    const setOpen = (on: boolean) => {
      r.dvd.classList.toggle('is-open', on);
      links.forEach((a) => { a.tabIndex = on ? 0 : -1; });
      if (on === wasOpen) return;
      wasOpen = on;
      r.pin.toggleAttribute('data-open', on);
      r.onOpen?.(on);
    };

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { start: () => seg('top').start, end: () => seg('top').end, scrub: 0.7, invalidateOnRefresh: true },
    });

    // 1 · la custodia ruota verso la camera e arriva al centro
    tl.addLabel('turn', 0)
      .to(r.dvd, { rotationY: 0, rotationX: 0, rotationZ: 0, duration: 3, ease: 'power2.inOut' }, 0)
      .fromTo(sheen, { xPercent: -130 }, { xPercent: 130, duration: 5, ease: 'power1.inOut' }, 0.4)
      .fromTo(r.progress, { scaleX: 0 }, { scaleX: 1, duration: 5.5 }, 0);
    if (mobile) {
      // il bordo entra dal basso; il testo sale e svanisce; la custodia sale nello spazio liberato
      tl.fromTo(r.rig, { x: dx, y: yOff, scale: s0 }, { y: yEdge, duration: 0.6, ease: 'power2.out', immediateRender: false }, 0)
        .to(r.copy, { autoAlpha: 0, y: -80, duration: 0.85, ease: 'power1.in' }, 0.3)
        .to(r.rig, { x: dx, y: dy, scale, duration: 1.85, ease: 'power2.inOut' }, 1.15);
    } else {
      tl.to(r.copy, { autoAlpha: 0, y: -40, duration: 1.4, ease: 'power1.in' }, 0.2)
        .to(r.rig, { x: dx, y: dy, scale, duration: 3, ease: 'power2.inOut' }, 0);
    }
    tl

    // 2 · l'anta si apre intorno alla cerniera; la coppia aperta resta centrata
      .addLabel('open', 3)
      .to(front, { rotationY: P.open, duration: 2.5, ease: 'power2.inOut' }, 'open')
      .set(disc, { visibility: 'visible' }, 'open+=0.35')
      // (telefono: l'anta aperta, più vicina alla camera, appare un poco più larga: si compensa)
      .to(r.rig, { x: () => dx() + (w() * scale()) * (mobile ? 0.535 : 0.5), duration: 2.5, ease: 'power2.inOut' }, 'open')

    // 3 · pausa ad anta aperta: c'è tempo per scegliere un capitolo
      .addLabel('hold', HERO_T.hold)
      .to(mobile && r.index ? [r.bar, r.index] : r.bar, { autoAlpha: 0, duration: 0.6 }, mobile ? HERO_T.spin - 0.5 : 'hold+=0.6')
    // 4 · il disco comincia a girare: il muro esplode (scrivania 3D), subito dopo esplode la custodia
      .addLabel('spin', HERO_T.spin)
      .to(disc, { rotation: 140, duration: HERO_T.end - HERO_T.spin, ease: 'power1.in' }, 'spin')
      .to(r.dvd, { '--burst': 1, duration: 1.1, ease: 'power2.out' }, HERO_T.burst)
      .to({}, { duration: HERO_T.end - HERO_T.hold }, 'hold');

    // lo stato aperto/chiuso segue la posizione, in entrambe le direzioni
    // il testo che svanisce non resta cliccabile
    let copyOff = false;
    tl.eventCallback('onUpdate', () => {
      setOpen(tl.time() >= tl.labels.open + 2.2);
      const off = tl.time() > (mobile ? 0.9 : 1.2);
      if (off !== copyOff) { copyOff = off; r.copy.inert = off; }
    });

    api.playToOpen = () => {
      const st = tl.scrollTrigger!;
      const at = st.start + (st.end - st.start) * ((tl.labels.hold + 0.2) / tl.duration());
      // telefono: subito all'indice, poi il focus sulla prima voce
      const first = () => { if (mobile) r.index?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true }); };
      gsap.to(window, { scrollTo: { y: at, autoKill: true }, duration: mobile ? 0.8 : 2.2, ease: mobile ? 'power2.out' : 'power1.inOut', onComplete: () => { st.getTween()?.progress(1); requestAnimationFrame(first); } });
    };
    api.close = () => { gsap.to(window, { scrollTo: { y: 0, autoKill: true }, duration: 1.6, ease: 'power1.inOut' }); };

    return () => {
      api.playToOpen = () => {}; api.close = () => {}; setOpen(false); r.copy.inert = false;
      document.documentElement.classList.remove('hero-tall');
      if (mobile) ScrollTrigger.removeEventListener('refreshInit', measure);
    };
  });

  return api;
}
