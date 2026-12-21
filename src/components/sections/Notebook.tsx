import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { notebook } from '../../data/site';
import { gsap, prefersReduced } from '../../lib/gsap';
import { useMedia } from '../../lib/useMedia';
import { SectionHead } from './SectionHead';
import { Scene } from '../../scenes/Scene';
import { seg, FLOW_MQ } from '../../scenes/layout';
import { useHas3d } from '../../lib/useHas3d';
import { pageRest } from '../../desk/nbTimeline';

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
 * Quaderno.
 * Con la scrivania 3D: la camera arriva sul quaderno, la copertina si apre e i fogli girano con lo scroll.
 *   "Precedente" / "Successivo" e le frecce scorrono fino alla pagina; qui resta il testo della pagina aperta
 *   (visibile sul telefono, per i lettori di schermo sul desktop, dove si legge sulle pagine 3D).
 * Senza 3D: quaderno HTML sfogliabile. Desktop: doppia pagina; telefono: una pagina che gira verso l'alto.
 */
export function Notebook() {
  const has3d = useHas3d();
  const flow = useMedia(FLOW_MQ);
  // la scena resta la stessa: cambia solo il contenuto (lo stato inerte e attivo lo gestisce lo Stage)
  return (
    <Scene id="quaderno" label="Quaderno" className="nbk">
      <div><SectionHead n="02" label="Quaderno" title="Lavori per clienti" sub="Identità visive e social" /></div>
      {has3d ? (flow ? <NotebookFlow /> : <Notebook3d />) : <NotebookFlat />}
    </Scene>
  );
}

/**
 * Telefono con la scrivania 3D: nella fascia in alto la pagina del quaderno, inquadrata da vicino.
 * Le pagine si girano solo con i pulsanti (lo scroll resta libero). Un tocco sulla pagina apre il logo originale;
 * "Scopri il progetto" apre concept e palette. Chiudendo restano la pagina e il focus sul pulsante.
 */
function NotebookFlow() {
  const [page, setPage] = useState(0);
  const [view, setView] = useState<'logo' | 'info' | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const last = notebook.length - 1;
  const cur = notebook[page];
  const go = (to: number) => {
    if (to < 0 || to > last || to === page) return;
    setPage(to);
    dispatchEvent(new CustomEvent('desk:nbgo', { detail: to }));
  };
  const show = (v: 'logo' | 'info', e: React.MouseEvent<HTMLElement>) => { opener.current = e.currentTarget; setView(v); };
  useEffect(() => {
    const d = dlg.current!;
    if (view && !d.open) { d.showModal(); d.scrollTop = 0; }
    if (!view && d.open) d.close();
  }, [view]);
  const onClosed = () => { setView(null); opener.current?.focus({ preventScroll: true }); };
  const logo = cur.shots[0];
  return (
    <>
      <button type="button" className="nbk__zoom" onClick={(e) => show('logo', e)} aria-label={`Ingrandisci il logo ${cur.title}`}>
        <span aria-hidden="true">⤢</span>
      </button>
      <div className="nbk__cur" data-enter>
        <p className="label" aria-live="polite"><span className="acc">{String(page + 1).padStart(2, '0')} / {String(notebook.length).padStart(2, '0')}</span> · {cur.client}</p>
        <h3>{cur.title}</h3>
        <p className="nbk__what">{cur.contribution.replace(/\.$/, '')}</p>
      </div>
      <div className="nbk__ctl" data-enter>
        <button type="button" className="btn btn--ghost" onClick={() => go(page - 1)} aria-disabled={page === 0} aria-label={page > 0 ? `Pagina precedente: ${notebook[page - 1].title}` : 'Pagina precedente'}>
          <span aria-hidden="true">←</span> Precedente
        </button>
        <p className="label" aria-hidden="true"><span className="acc">Pagina {page + 1} di {notebook.length}</span> · {cur.title}</p>
        <button type="button" className="btn btn--ghost" onClick={() => go(page + 1)} aria-disabled={page === last} aria-label={page < last ? `Pagina successiva: ${notebook[page + 1].title}` : 'Pagina successiva'}>
          Successivo <span aria-hidden="true">→</span>
        </button>
      </div>
      <p className="nbk__acts" data-enter>
        <button type="button" className="btn btn--fill" onClick={(e) => show('info', e)}>Scopri il progetto</button>
        <button type="button" className="btn" onClick={(e) => show('logo', e)}>Ingrandisci il logo</button>
      </p>
      {createPortal(
        <dialog className="zdlg" ref={dlg} aria-labelledby="nbk-dlg-h" onClose={onClosed} onClick={(e) => { if (e.target === dlg.current) setView(null); }}>
          <div className="zdlg__bar">
            <span className="label acc">Quaderno · {String(page + 1).padStart(2, '0')} / {String(notebook.length).padStart(2, '0')}</span>
            <button type="button" className="btn btn--ghost zdlg__x" onClick={() => setView(null)}>Chiudi <span aria-hidden="true">✕</span></button>
          </div>
          <div className="zdlg__body">
            {view === 'logo' && (
              <>
                <h2 id="nbk-dlg-h" className="sr">Logo {cur.title}</h2>
                <img className="zdlg__img" src={logo.src} alt={logo.alt} width={logo.w} height={logo.h} />
                <p className="label zdlg__hint">File originale · {cur.title}</p>
              </>
            )}
            {view === 'info' && (
              <>
                <p className="label">{cur.client}</p>
                <h2 id="nbk-dlg-h">{cur.title}</h2>
                <p><b className="label acc">Il concept</b><br />{cur.idea}</p>
                <p><b className="label acc">Il mio lavoro</b><br />{cur.contribution}</p>
                <div className="nbk__colors">
                  <p className="label">Palette del logo</p>
                  <ul>{cur.colors.map((c) => <li key={c.hex}><i style={{ background: c.hex }} />{c.name}<span>{c.hex}</span></li>)}</ul>
                </div>
                <div className="zdlg__shots">
                  {cur.shots.map((sh) => <img key={sh.src} src={sh.src} alt={sh.alt} width={sh.w} height={sh.h} loading="lazy" decoding="async" />)}
                </div>
              </>
            )}
          </div>
        </dialog>, document.body)}
    </>
  );
}

function Notebook3d() {
  const [page, setPage] = useState(0);
  const last = notebook.length - 1;
  useEffect(() => {
    const on = (e: Event) => setPage((e as CustomEvent<number>).detail);
    addEventListener('desk:nbpage', on);
    return () => removeEventListener('desk:nbpage', on);
  }, []);
  const go = (to: number) => {
    if (to < 0 || to > last) return;
    const s = seg('quaderno');
    gsap.to(window, { scrollTo: { y: s.start + (s.end - s.start) * pageRest(to), autoKill: true }, duration: 0.9, ease: 'power2.inOut', onComplete: () => setPage(to) });
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(page + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(page - 1); }
  };
  const cur = notebook[page];
  return (
    <>
      <div className="nbk__now">
        <div className="nbk__page--l"><PageText p={cur} n={page} /></div>
      </div>
      <div className="nbk__ctl" onKeyDown={onKey}>
        <button type="button" className="btn btn--ghost" onClick={() => go(page - 1)} aria-disabled={page === 0}>
          <span aria-hidden="true">←</span> Precedente
        </button>
        <p className="label" aria-hidden="true"><span className="acc">{String(page + 1).padStart(2, '0')}</span> / {String(notebook.length).padStart(2, '0')} · {cur.title}</p>
        <button type="button" className="btn btn--ghost" onClick={() => go(page + 1)} aria-disabled={page === last}>
          Successivo <span aria-hidden="true">→</span>
        </button>
      </div>
      <p className="sr" aria-live="polite">{`${cur.title}, pagina ${page + 1} di ${notebook.length}`}</p>
    </>
  );
}

function NotebookFlat() {
  const mobile = useMedia('(max-width: 820px)');
  const [shown, setShown] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const pageArea = useRef<HTMLDivElement>(null);
  const last = notebook.length - 1;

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
    <>

      <div className="nbk__stage" onKeyDown={onKey} data-enter>
        <div className={`nbk__book${mobile ? ' is-single' : ''}`} role="group" aria-roledescription="quaderno"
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
    </>
  );
}
