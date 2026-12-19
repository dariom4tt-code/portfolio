import { useLayoutEffect, useRef, useState } from 'react';
import { notebook } from '../../data/site';
import { gsap, useGSAP, prefersReduced } from '../../lib/gsap';
import { useMedia } from '../../lib/useMedia';
import { SectionHead } from './SectionHead';
import { Scene } from '../../scenes/Scene';
import { seg } from '../../scenes/layout';

type Item = (typeof notebook)[number];
type Turn = { from: number; to: number; dir: 1 | -1 };

/* ---- contenuti di una pagina: testo (sinistra) e visual (destra) ---- */
function PageText({ p, n }: { p: Item; n: number }) {
  return (
    <div className="nbk__text">
      <p className="nbk__label" data-pop><span>{String(n + 1).padStart(2, '0')}</span> · {p.client}</p>
      <h3 data-pop>{p.title}</h3>
      <p data-pop>{p.idea}</p>
      <p className="nbk__mine" data-pop><b>Il mio lavoro</b> {p.contribution}</p>
      <div className="nbk__colors" data-pop>
        <p className="nbk__label">Colori del logo</p>
        <ul>{p.colors.map((c) => <li key={c.hex} data-pop><i style={{ background: c.hex }} />{c.name}<span>{c.hex}</span></li>)}</ul>
      </div>
    </div>
  );
}
function PageVisual({ p }: { p: Item }) {
  return (
    <div className="nbk__visual" data-count={p.shots.length}>
      {p.shots.map((s, i) => (
        <figure key={s.src} data-pop className={i === 0 ? 'is-logo' : ''}>
          <img src={s.src} alt={s.alt} width={s.w} height={s.h} loading="lazy" decoding="async" />
        </figure>
      ))}
    </div>
  );
}
function PageFull({ p, n }: { p: Item; n: number }) {
  return <div className="nbk__full"><PageVisual p={p} /><PageText p={p} n={n} /></div>;
}

/**
 * Quaderno: la copertina si apre con lo scroll (scrub, reversibile), le pagine si girano con
 * "Precedente" / "Successivo" o con le frecce. Senza animazione ogni pagina resta leggibile.
 * Desktop: doppia pagina, il foglio gira intorno alla spirale centrale. Telefono: una pagina, il foglio gira verso l'alto.
 */
export function Notebook() {
  const mobile = useMedia('(max-width: 820px)');
  const [shown, setShown] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const root = useRef<HTMLElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const pageArea = useRef<HTMLDivElement>(null);
  const last = notebook.length - 1;

  // apertura della copertina legata allo scroll
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add({ d: '(min-width: 821px) and (prefers-reduced-motion: no-preference)', m: '(max-width: 820px) and (prefers-reduced-motion: no-preference)' }, (ctx) => {
      // la copertina si apre nella prima parte del tratto della scena
      const st = { start: () => seg('quaderno').start, end: () => seg('quaderno').start + (seg('quaderno').end - seg('quaderno').start) * 0.42, scrub: 0.6, invalidateOnRefresh: true };
      if (ctx.conditions?.d) {
        gsap.timeline({ scrollTrigger: st })
          .fromTo(book.current, { xPercent: -25 }, { xPercent: 0, duration: 1, ease: 'power2.inOut' }, 0)
          .fromTo(cover.current, { rotationY: 0, z: 2 }, { rotationY: -180, z: -3, duration: 1, ease: 'power2.inOut' }, 0)
          .fromTo(left.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.5)
          .fromTo(cover.current, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.08 }, 0.92);
      } else {
        gsap.timeline({ scrollTrigger: st })
          .fromTo(cover.current, { rotationX: 0 }, { rotationX: 172, duration: 1, ease: 'power2.inOut' }, 0)
          .fromTo(cover.current, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.15 }, 0.85);
      }
    });
  }, { scope: root, dependencies: [mobile] });

  // giro di pagina
  useLayoutEffect(() => {
    if (!turn || !leaf.current) return;
    const done = () => {
      setShown(turn.to);
      setTurn(null);
    };
    const prop = mobile ? 'rotationX' : 'rotationY';
    const [a, b] = mobile ? (turn.dir > 0 ? [0, 180] : [180, 0]) : (turn.dir > 0 ? [0, -180] : [0, 180]);
    const tw = gsap.fromTo(leaf.current, { [prop]: a }, { [prop]: b, duration: 0.85, ease: 'power2.inOut', onComplete: done });
    return () => { tw.kill(); };
  }, [turn, mobile]);

  // entrata breve di logo, colori e testo nella pagina appena aperta
  useLayoutEffect(() => {
    if (turn || prefersReduced() || !pageArea.current) return;
    const els = pageArea.current.querySelectorAll('[data-pop]');
    if (!els.length || !pageArea.current.dataset.ready) { pageArea.current.dataset.ready = '1'; return; }
    gsap.fromTo(els, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out', clearProps: 'all' });
  }, [shown, turn]);

  const go = (to: number) => {
    if (turn || to < 0 || to > last || to === shown) return;
    if (prefersReduced()) { setShown(to); return; }
    setTurn({ from: shown, to, dir: to > shown ? 1 : -1 });
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(shown + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(shown - 1); }
  };

  // cosa mostrano le metà sotto il foglio che gira
  const target = turn ? turn.to : shown;
  const lIdx = turn ? (turn.dir > 0 ? turn.from : turn.to) : shown;
  const rIdx = turn ? (turn.dir > 0 ? turn.to : turn.from) : shown;
  const mIdx = turn ? (turn.dir > 0 ? turn.to : turn.from) : shown;
  const cur = notebook[target];

  return (
    <Scene id="quaderno" label="Quaderno" className="nbk" ref={root}>
      <div><SectionHead n="02" label="Quaderno" title="Lavori per clienti" sub="Identità visive e social" /></div>

      <div className="nbk__stage" onKeyDown={onKey} data-enter>
        <div className={`nbk__book${mobile ? ' is-single' : ''}`} ref={book} role="group" aria-roledescription="quaderno"
          aria-label={`Quaderno: ${cur.title}, pagina ${target + 1} di ${notebook.length}`}>
          <div ref={pageArea} className="nbk__pages">
            {mobile ? (
              <div className="nbk__page nbk__page--full"><PageFull p={notebook[mIdx]} n={mIdx} /></div>
            ) : (
              <>
                <div className="nbk__page nbk__page--l" ref={left}><PageText p={notebook[lIdx]} n={lIdx} /></div>
                <div className="nbk__page nbk__page--r"><PageVisual p={notebook[rIdx]} /></div>
              </>
            )}
          </div>

          {turn && (
            <div className={`nbk__leaf ${mobile ? 'nbk__leaf--m' : turn.dir > 0 ? 'nbk__leaf--r' : 'nbk__leaf--l'}`} ref={leaf} aria-hidden="true">
              {mobile ? (
                <div className="nbk__face nbk__page"><PageFull p={notebook[turn.dir > 0 ? turn.from : turn.to]} n={turn.dir > 0 ? turn.from : turn.to} /></div>
              ) : turn.dir > 0 ? (
                <>
                  <div className="nbk__face nbk__page"><PageVisual p={notebook[turn.from]} /></div>
                  <div className="nbk__face nbk__face--back nbk__page"><PageText p={notebook[turn.to]} n={turn.to} /></div>
                </>
              ) : (
                <>
                  <div className="nbk__face nbk__page"><PageText p={notebook[turn.from]} n={turn.from} /></div>
                  <div className="nbk__face nbk__face--back nbk__page"><PageVisual p={notebook[turn.to]} /></div>
                </>
              )}
            </div>
          )}

          <div className="nbk__cover" ref={cover} aria-hidden="true">
            <div className="nbk__face nbk__cover-out">
              <p className="label">Portfolio · 2018 – oggi</p>
              <b>Il quaderno<br />dei lavori</b>
              <span className="label">Identità visive · social · clienti reali</span>
            </div>
            <div className="nbk__face nbk__face--back nbk__cover-in" />
          </div>
          <i className="nbk__rings" aria-hidden="true" />
        </div>
      </div>

      <div className="nbk__ctl" onKeyDown={onKey} data-enter>
        <button type="button" className="btn btn--ghost" onClick={() => go(shown - 1)} aria-disabled={shown === 0} aria-controls="quaderno">
          <span aria-hidden="true">←</span> Precedente
        </button>
        <p className="label" aria-hidden="true"><span className="acc">{String(target + 1).padStart(2, '0')}</span> / {String(notebook.length).padStart(2, '0')} · {cur.title}</p>
        <button type="button" className="btn btn--ghost" onClick={() => go(shown + 1)} aria-disabled={shown === last} aria-controls="quaderno">
          Successivo <span aria-hidden="true">→</span>
        </button>
      </div>
      <p className="sr" aria-live="polite">{`${cur.title}, pagina ${target + 1} di ${notebook.length}`}</p>
    </Scene>
  );
}
