import { useEffect, useRef, type ReactNode } from 'react';
import { gsap, ScrollTrigger, useGSAP, MQ } from '../lib/gsap';
import { stage, computeLayout, sceneAt, SCENES, seg } from './layout';
import { installLinkHandling, navigate, resolve } from './nav';
import { DeskCanvas } from '../desk/DeskCanvas';
import { installNbLinks } from '../lib/nbStore';

/**
 * Lo stage: una pellicola alta (scroll nativo) e una scena fissa sopra. GSAP legge lo scroll e anima;
 * React non si ri-renderizza durante lo scroll. Visibilità della scena attiva, voce di menu e binario
 * vengono aggiornati direttamente nel DOM.
 */
export function Stage({ children }: { children: ReactNode }) {
  const reel = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const scenes = () => Array.from(root.current!.querySelectorAll<HTMLElement>('.scene'));
    const wipes = Array.from(root.current!.querySelectorAll<HTMLElement>('.wipe'));
    const rail = document.querySelector<HTMLElement>('.rail');
    const navLinks = () => Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-navlink]'));

    const setHeight = () => {
      computeLayout();
      reel.current!.style.height = `${stage.total + stage.vh}px`;
      reel.current!.dataset.segs = JSON.stringify(stage.segs.map((s) => [s.id, s.start, s.end])); // usato dai test
    };
    setHeight();
    ScrollTrigger.addEventListener('refreshInit', setHeight);

    let active = -1;
    const apply = (y: number) => {
      const i = sceneAt(y);
      if (i === active) return;
      active = i;
      const list = scenes();
      // le scene inattive sono trasparenti e inerti: fuori dal tab e dai lettori di schermo
      // (in flusso, sul telefono, tutte le scene sono nella pagina e restano raggiungibili)
      if (stage.flow) list.forEach((s) => { s.classList.add('is-active'); s.removeAttribute('inert'); });
      else list.forEach((s, k) => { s.classList.toggle('is-active', k === i); s.toggleAttribute('inert', k !== i); });
      const id = SCENES[i].id;
      navLinks().forEach((a) => {
        const on = a.getAttribute('href') === `#${id}`;
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      rail?.style.setProperty('--active', String(i));
      document.documentElement.dataset.scene = id;
      window.dispatchEvent(new CustomEvent('scenechange', { detail: id }));
    };

    const mm = gsap.matchMedia();
    mm.add(MQ.reduced, () => {
      scenes().forEach((s) => { s.classList.add('is-active'); s.removeAttribute('inert'); });
      return () => { active = -1; apply(scrollY); };
    });
    mm.add(MQ.desktop, () => {
      // regia generale: scena attiva, avanzamento, aggancio dolce fuori dalle transizioni
      ScrollTrigger.create({
        start: 0, end: () => stage.total,
        onUpdate: (self) => { apply(self.scroll()); rail?.style.setProperty('--p', self.progress.toFixed(4)); },
        onRefresh: (self) => apply(self.scroll()),
        snap: {
          // posizione reale, non quella proiettata dalla velocità: un salto lungo non deve agganciarsi a caso
          snapTo: (v: number, self?: ScrollTrigger) => {
            const y = self ? self.scroll() : v * stage.total;
            const s = stage.segs;
            for (let i = 0; i < s.length - 1; i++) {
              if (y > s[i].end && y < s[i + 1].start) {
                const mid = (s[i].end + s[i + 1].start) / 2;
                return (y < mid ? s[i].end : s[i + 1].start + 1) / stage.total;
              }
            }
            return y / stage.total;
          },
          duration: { min: 0.25, max: 0.7 }, delay: 0.12, ease: 'power2.inOut',
        },
      });

      // transizioni: la scena esce, il retino copre, la successiva entra
      stage.segs.slice(0, -1).forEach((_s, i) => {
        const A = scenes()[i], B = scenes()[i + 1], wipe = wipes[i];
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { start: () => stage.segs[i].end, end: () => stage.segs[i + 1].start, scrub: 0.4, invalidateOnRefresh: true },
        });
        // dalla prima schermata: muro e custodia sono già esplosi, restano i frammenti; la camera entra nel buco
        if (i === 0) tl.to(A.querySelector('.scene__inner'), { opacity: 0, duration: 0.14, ease: 'power1.in' }, 0);
        else tl.to(A.querySelector('.scene__inner'), { yPercent: -4, opacity: 0, duration: 0.4, ease: 'power1.in' }, 0);
        tl
          .fromTo(wipe, { '--d': '0px' }, { '--d': '13px', duration: 0.5, ease: 'power2.in' }, 0)
          .fromTo(wipe.querySelector('.wipe__label'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 0.2)
          .to(wipe.querySelector('.wipe__label'), { autoAlpha: 0, y: -20, duration: 0.25 }, 0.55)
          .to(wipe, { '--d': '0px', duration: 0.5, ease: 'power2.out' }, 0.5)
          .fromTo(B.querySelectorAll('[data-enter]'), { autoAlpha: 0, y: 46 },
            { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.05, ease: 'power2.out' }, 0.56);
      });

      // contenuto più alto dello schermo: scorre dentro la scena durante il suo tratto
      scenes().forEach((s, i) => {
        if (i === 0) return;
        const c = s.querySelector<HTMLElement>('.scene__content')!;
        const over = () => Math.max(0, c.scrollHeight - s.clientHeight);
        gsap.fromTo(c, { y: 0 }, {
          y: () => -over(), ease: 'none',
          scrollTrigger: { start: () => stage.segs[i].start + stage.vh * 0.05, end: () => stage.segs[i].end - stage.vh * 0.05, scrub: 0.4, invalidateOnRefresh: true },
        });
      });
      return () => { active = -1; };
    });

    /*
     * Telefono: scene in flusso. In alto la fascia visiva (scrivania 3D, disegnata dalla regia 3D), sotto il testo.
     * Niente retino, niente scorrimento interno, niente aggancio: si legge scorrendo normalmente.
     */
    mm.add(MQ.mobile, () => {
      setHeight();
      ScrollTrigger.create({
        start: 0, end: () => stage.total,
        onUpdate: (self) => apply(self.scroll()),
        onRefresh: (self) => apply(self.scroll()),
      });
      // l'apertura sparisce mentre la camera entra nel buco del muro
      const hero = scenes()[0].querySelector('.scene__inner');
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { start: () => stage.segs[0].end, end: () => stage.segs[1].start, scrub: 0.4, invalidateOnRefresh: true } })
        .to(hero, { autoAlpha: 0, duration: 0.14, ease: 'power1.in' }, 0)
        .to({}, { duration: 0.86 });
      // i testi entrano mentre la camera arriva sull'oggetto
      scenes().forEach((s, i) => {
        if (i === 0) return;
        gsap.fromTo(s.querySelectorAll('[data-enter]'), { autoAlpha: 0, y: 30 }, {
          autoAlpha: 1, y: 0, stagger: 0.05, ease: 'power2.out',
          scrollTrigger: { start: () => stage.segs[i].start - stage.vh * 0.4, end: () => stage.segs[i].start, scrub: 0.4, invalidateOnRefresh: true },
        });
      });
      // contenuti che cambiano altezza (player, immagini, font): si rimisurano i tratti
      let t = 0;
      const ro = new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 120); });
      scenes().slice(1).forEach((s) => ro.observe(s.querySelector('.scene__content')!));
      return () => { ro.disconnect(); clearTimeout(t); active = -1; };
    });

    return () => ScrollTrigger.removeEventListener('refreshInit', setHeight);
  }, { scope: root });

  // link interni, Indietro/Avanti, link diretto all'apertura
  useEffect(() => {
    const off = installLinkHandling();
    const offNb = installNbLinks();
    const first = () => { if (location.hash) navigate(location.hash, { instant: true }); };
    first();
    document.fonts?.ready.then(() => { ScrollTrigger.refresh(); first(); });
    // telefono: i tratti si misurano dalla pagina e cambiano mentre arrivano font, 3D e contenuti.
    // Arrivando da un link diretto la pagina resta agganciata alla destinazione finché non si scorre.
    let anchor: string | null = location.hash || null;
    const release = () => { anchor = null; };
    const keep = () => {
      const r = anchor && stage.flow ? resolve(anchor) : null;
      if (r) window.scrollTo({ top: seg(r.scene).start + 1, behavior: 'instant' as ScrollBehavior });
    };
    ScrollTrigger.addEventListener('refresh', keep);
    addEventListener('wheel', release, { passive: true });
    addEventListener('touchmove', release, { passive: true });
    addEventListener('hashchange', release);
    const t = window.setTimeout(release, 10000);
    return () => {
      off(); offNb(); clearTimeout(t);
      ScrollTrigger.removeEventListener('refresh', keep);
      removeEventListener('wheel', release); removeEventListener('touchmove', release); removeEventListener('hashchange', release);
    };
  }, []);

  return (
    <div className="stage-root" ref={root}>
      <div className="reel" ref={reel} style={{ height: `${stage.total + stage.vh}px` }}>
        <div className="stage">
          <DeskCanvas />
          {children}
          {stage.segs.slice(1).map((s) => (
            <div className="wipe" key={s.id} aria-hidden="true">
              <span className="wipe__label"><b>{String(s.index + 1).padStart(2, '0')}</b> {s.label}</span>
            </div>
          ))}
          <p className="ff" id="ff-osd" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export function Rail() {
  return (
    <nav className="rail" aria-label="Scene" style={{ ['--n' as string]: SCENES.length }}>
      <i className="rail__track"><i /></i>
      <ol>
        {SCENES.map((s, i) => (
          <li key={s.id} style={{ ['--i' as string]: i }}>
            <a href={`#${s.id}`} data-navlink><span className="sr">{s.label}</span><i aria-hidden="true">{String(i + 1).padStart(2, '0')}</i></a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
