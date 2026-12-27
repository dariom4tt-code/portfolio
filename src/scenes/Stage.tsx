import { installTouchPace } from './touchPace';
import { useEffect, useRef, type ReactNode } from 'react';
import { gsap, ScrollTrigger, useGSAP, MQ } from '../lib/gsap';
import { stage, computeLayout, sceneAt, SCENES, GAP, CV_DESK, settle, settled } from './layout';
import { installLinkHandling, navigate, resolve, targetOf } from './nav';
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
      reel.current!.dataset.segs = JSON.stringify(stage.segs.map((s) => [s.id, s.start, s.end, s.marks ?? null])); // usato dai test
    };
    setHeight();
    ScrollTrigger.addEventListener('refreshInit', setHeight);

    let active = -1;
    /** refresh: si riapplicano gli stati anche con la stessa scena (una sezione rimontata, per esempio ruotando
     *  lo schermo tra telefono e desktop, nasce senza: resterebbe invisibile) */
    const apply = (y: number, refresh = false) => {
      const i = sceneAt(y);
      if (i === active && !refresh) return;
      const changed = i !== active;
      active = i;
      const list = scenes();
      // le scene inattive sono trasparenti e inerti: fuori dal tab e dai lettori di schermo
      // (in flusso, sul telefono, tutte le scene sono nella pagina e restano raggiungibili)
      if (stage.flow) list.forEach((s) => { s.classList.add('is-active'); s.removeAttribute('inert'); });
      else list.forEach((s, k) => { s.classList.toggle('is-active', k === i); s.toggleAttribute('inert', k !== i); });
      if (!changed) return;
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
        onRefresh: (self) => apply(self.scroll(), true),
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
        // (autoAlpha: svanita, la scena che esce non resta cliccabile fino a metà transizione)
        if (i === 0) tl.to(A.querySelector('.scene__inner'), { autoAlpha: 0, duration: 0.14, ease: 'power1.in' }, 0);
        else tl.to(A.querySelector('.scene__inner'), { yPercent: -4, autoAlpha: 0, duration: 0.4, ease: 'power1.in' }, 0);
        tl
          .fromTo(wipe, { '--d': '0px' }, { '--d': '13px', duration: 0.5, ease: 'power2.in' }, 0)
          .fromTo(wipe.querySelector('.wipe__label'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 0.2)
          .to(wipe.querySelector('.wipe__label'), { autoAlpha: 0, y: -20, duration: 0.25 }, 0.55)
          .to(wipe, { '--d': '0px', duration: 0.5, ease: 'power2.out' }, 0.5)
          .fromTo(B.querySelectorAll('[data-enter]'), { autoAlpha: 0, y: 46 },
            { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.05, ease: 'power2.out' }, 0.56);
      });

      // contenuto più alto dello schermo: scorre dentro la scena durante il suo tratto
      // (curriculum: solo nel tratto di lettura; poi il testo lascia il monitor ai programmi)
      scenes().forEach((s, i) => {
        if (i === 0) return;
        const c = s.querySelector<HTMLElement>('.scene__content')!;
        const over = () => Math.max(0, c.scrollHeight - s.clientHeight);
        const cv = SCENES[i].id === 'cv';
        const L = () => stage.segs[i].end - stage.segs[i].start;
        gsap.fromTo(c, { y: 0 }, {
          y: () => -over(), ease: 'none',
          scrollTrigger: {
            start: () => stage.segs[i].start + stage.vh * 0.05,
            end: () => (cv ? stage.segs[i].start + L() * CV_DESK.read : stage.segs[i].end - stage.vh * 0.05), scrub: 0.4, invalidateOnRefresh: true,
          },
        });
        if (cv) {
          // il CV si legge da subito (mentre il PC si accende); finita la lettura lascia il monitor ai programmi.
          // Una sola animazione per l'opacità: due animazioni sulla stessa proprietà si contendevano il valore
          gsap.fromTo(c, { autoAlpha: 1 }, {
            autoAlpha: 0, ease: 'power1.in', immediateRender: false,
            scrollTrigger: { start: () => stage.segs[i].start + L() * CV_DESK.read, end: () => stage.segs[i].start + L() * CV_DESK.free, scrub: 0.3, invalidateOnRefresh: true },
          });
        }
      });
      return () => { active = -1; };
    });

    /*
     * Telefono: scene in flusso. In alto la fascia visiva (scrivania 3D, disegnata dalla regia 3D), sotto il testo.
     * Niente retino, niente scorrimento interno, niente aggancio: si legge scorrendo normalmente.
     */
    mm.add(MQ.mobile, () => {
      setHeight();
      // scene in cui l'oggetto racconta il lavoro: il pannello è ritagliato al bordo della fascia (anche per i tocchi)
      const clip = (y: number) => {
        scenes().forEach((s, i) => {
          if (!i || !s.classList.contains('is-protect')) return;
          const m = Math.round(stage.band[i] + GAP - (stage.panel[i] - y));
          s.style.setProperty('--clip', `${Math.max(-4000, m)}px`);
        });
      };
      // scena corrente (oggetto fermo nella fascia): i comandi sull'oggetto restano sopra la fascia
      let band = '';
      const bandAt = (y: number) => {
        const s = stage.segs.find((x, i) => i > 0 && y >= x.start - 2 && y <= x.end + 2);
        const id = s ? s.id : '';
        if (id === band) return;
        band = id;
        document.documentElement.dataset.band = id;
        window.dispatchEvent(new CustomEvent('bandchange', { detail: id }));
      };
      const update = (y: number, refresh = false) => { apply(y, refresh); clip(y); bandAt(y); };
      ScrollTrigger.create({
        start: 0, end: () => stage.total,
        onUpdate: (self) => update(self.scroll()),
        onRefresh: (self) => update(self.scroll(), true),
      });
      // l'apertura sparisce mentre la camera entra nel buco del muro
      const hero = scenes()[0].querySelector('.scene__inner');
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { start: () => stage.segs[0].end, end: () => stage.segs[1].start, scrub: 0.4, invalidateOnRefresh: true } })
        // (quasi trasparente non intercetta più i clic)
        .to(hero, { autoAlpha: 0, duration: 0.14, ease: 'power1.in', onUpdate() { (hero as HTMLElement).style.pointerEvents = this.progress() > 0.6 ? 'none' : ''; } }, 0)
        .to({}, { duration: 0.86 });
      // i testi entrano alla fine del movimento della camera (il video: dopo la cassetta, a TV accesa sull'anteprima).
      // Variabile CSS sulla scena: vale anche per i contenuti che React monta dopo (versione 3D, player…)
      SCENES.forEach((sc, i) => {
        if (i === 0) return;
        const k = sc.id === 'video' ? 0.1 : 0.3;
        // la sezione si cerca ogni volta: la versione 3D di una scena può sostituirla
        const set = (p: number) => {
          const s = document.getElementById(sc.id);
          if (!s) return;
          s.style.setProperty('--enter', p.toFixed(3)); s.classList.toggle('is-pre', p <= 0.001);
          // testi ancora quasi trasparenti: niente clic (nessun livello invisibile sopra la scena)
          s.classList.toggle('is-entering', p < 0.5);
        };
        ScrollTrigger.create({
          start: () => stage.segs[i].start - stage.vh * k, end: () => stage.segs[i].start,
          onUpdate: (self) => set(self.progress), onRefresh: (self) => set(self.progress),
        });
      });
      // contenuti che cambiano altezza (player, immagini, font): si rimisurano i tratti
      // (la pellicola cresce con la pagina; la versione 3D delle scene arriva dopo la scrivania)
      let t = 0;
      const later = () => { clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 120); };
      const ro = new ResizeObserver(later);
      ro.observe(reel.current!);
      const html = document.documentElement, mode = () => `${html.classList.contains('has-3d')}${html.classList.contains('flat')}`;
      let was = mode();
      const mo = new MutationObserver(() => { const m = mode(); if (m !== was) { was = m; later(); } });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      return () => {
        ro.disconnect(); mo.disconnect(); clearTimeout(t); active = -1;
        delete document.documentElement.dataset.band;
        scenes().forEach((s) => { s.style.removeProperty('--clip'); s.style.removeProperty('--enter'); s.classList.remove('is-pre', 'is-entering'); });
      };
    });

    // una scena rimontata (es. ruotando tra telefono e desktop cambia versione) nasce senza stato: si rimisura tutto
    let rt = 0;
    const so = new MutationObserver((list) => {
      const added = list.some((m) => Array.from(m.addedNodes).some((n) => n instanceof HTMLElement && n.classList.contains('scene')));
      if (added) { clearTimeout(rt); rt = window.setTimeout(() => ScrollTrigger.refresh(), 60); }
    });
    so.observe(root.current!, { childList: true, subtree: true });
    // arriva (o si perde) la scrivania 3D: il tratto di Chi sono dipende dal testo nella versione 3D. Stessa scena, stesso punto
    const html = document.documentElement;
    let had3d = html.classList.contains('has-3d');
    const mo3 = new MutationObserver(() => {
      const m = html.classList.contains('has-3d');
      if (m === had3d) return;
      had3d = m;
      dispatchEvent(new Event('stage:hold'));
      clearTimeout(rt); rt = window.setTimeout(() => ScrollTrigger.refresh(), 60);
    });
    mo3.observe(html, { attributes: true, attributeFilter: ['class'] });

    return () => { so.disconnect(); mo3.disconnect(); clearTimeout(rt); ScrollTrigger.removeEventListener('refreshInit', setHeight); };
  }, { scope: root });

  // link interni, Indietro/Avanti, link diretto all'apertura
  useEffect(() => {
    const off = installLinkHandling();
    const offTouch = installTouchPace();
    const offNb = installNbLinks();
    const first = () => { if (location.hash) navigate(location.hash, { instant: true }); };
    first();
    document.fonts?.ready.then(() => { ScrollTrigger.refresh(); first(); });
    // telefono: i tratti si misurano dalla pagina e cambiano mentre arrivano font, 3D e contenuti.
    // Arrivando da un link diretto la pagina resta agganciata alla destinazione finché non si scorre.
    let anchor: string | null = location.hash || null;
    const release = () => { anchor = null; };
    // rotazione o nuova dimensione: la stessa scena, allo stesso punto del suo tratto (non lo stesso numero di px).
    // La posizione si annota scorrendo; al cambio di dimensione si congela, e a ogni rimisura della pellicola si rimette.
    let pos: { i: number; f: number } | null = null;
    const track = () => {
      if (settle.busy || !stage.segs.length) return;
      const i = sceneAt(scrollY), s = stage.segs[i];
      pos = { i, f: (scrollY - s.start) / Math.max(1, s.end - s.start) };
    };
    let w0 = innerWidth, h0 = innerHeight, settleT = 0;
    const done = () => { clearTimeout(settleT); settled(); track(); };
    const hold = () => {
      if (!pos) return;
      settle.busy = true;
      clearTimeout(settleT); settleT = window.setTimeout(done, 1500); // in ogni caso, anche senza rimisura
    };
    const onResize = () => {
      // (la barra degli indirizzi del telefono cambia solo un po' l'altezza: non conta)
      if (innerWidth === w0 && Math.abs(innerHeight - h0) < 150) return;
      w0 = innerWidth; h0 = innerHeight;
      hold();
    };
    const keep = () => {
      // (anche su desktop: il tratto di Chi sono dipende dal testo e cambia quando arrivano caratteri e 3D)
      const r = anchor ? resolve(anchor) : null;
      const s = pos && stage.segs[pos.i];
      if (r) window.scrollTo({ top: targetOf(r), behavior: 'instant' as ScrollBehavior });
      else if (settle.busy && pos && s) window.scrollTo({ top: Math.round(s.start + pos.f * Math.max(1, s.end - s.start)), behavior: 'instant' as ScrollBehavior });
      // finita l'ultima rimisura (i contenuti cambiano altezza a ondate), la pagina è sistemata
      if (settle.busy) { clearTimeout(settleT); settleT = window.setTimeout(done, 350); }
    };
    track();
    addEventListener('scroll', track, { passive: true });
    addEventListener('resize', onResize);
    // cambio di versione delle scene senza cambio di dimensione (3D perso o ripristinato): stessa regola
    addEventListener('stage:hold', hold);
    ScrollTrigger.addEventListener('refresh', keep);
    addEventListener('wheel', release, { passive: true });
    addEventListener('touchmove', release, { passive: true });
    addEventListener('hashchange', release);
    const t = window.setTimeout(release, 10000);
    return () => {
      off(); offTouch(); offNb(); clearTimeout(t); clearTimeout(settleT);
      removeEventListener('scroll', track); removeEventListener('resize', onResize); removeEventListener('stage:hold', hold);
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
              <span className="wipe__label"><b>{String(s.index).padStart(2, '0')}</b> {s.label}</span>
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
            <a href={`#${s.id}`} data-navlink><span className="sr">{s.label}</span><i aria-hidden="true">{String(i).padStart(2, '0')}</i></a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
