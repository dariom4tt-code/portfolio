import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { notebook } from '../../data/site';
import { gsap, prefersReduced } from '../../lib/gsap';
import { useMedia } from '../../lib/useMedia';
import { SectionHead } from './SectionHead';
import { Scene } from '../../scenes/Scene';
import { seg, FLOW_MQ, stage, SCENES, GAP } from '../../scenes/layout';
import { useHas3d } from '../../lib/useHas3d';
import { pageRest } from '../../desk/nbTimeline';
import { useNbPage, nbPage, setNbPage } from '../../lib/nbStore';
import { useOverlay } from '../../lib/useOverlay';
import { ZoomPane } from '../ZoomPane';

type Item = (typeof notebook)[number];
type Turn = { from: number; to: number; dir: 1 | -1 };

/* ---- contenuti di una pagina: testo (sinistra) e visual (destra) ---- */
function PageText({ p, n }: { p: Item; n: number }) {
  return (
    <div className="nbk__text">
      <p className="nbk__label" data-pop><span>{String(n + 1).padStart(2, '0')}</span> · {p.client}</p>
      <h3 data-pop>{p.title}</h3>
      <p data-pop>{p.idea}</p>
      <p className="nbk__mine" data-pop><b>Il mio contributo</b> {p.contribution}</p>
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
  if (has3d && flow) return <NotebookFlowScene />;
  return (
    <Scene id="quaderno" label="Quaderno" className="nbk">
      <div><SectionHead n="02" label="Lavori grafici" title="Il quaderno" sub="Identità visive e social per clienti" /></div>
      {has3d ? <Notebook3d /> : <NotebookFlat />}
    </Scene>
  );
}

/** pagine del lettore, in fila: ogni lavoro ha le sue (ClimbCity: logo, countdown, dopo il lancio…) */
const SHEETS = notebook.flatMap((w, wi) => w.sheets.map((sh, si) => ({ ...sh, wi, si, n: w.sheets.length })));
const firstSheet = (wi: number) => SHEETS.findIndex((x) => x.wi === wi);

/** un gesto orizzontale = una pagina; un tocco fermo = azione; lo scorrimento verticale resta alla pagina */
function useSwipe(onStep: (d: 1 | -1) => void, onTap?: (e: React.MouseEvent) => void) {
  const from = useRef<{ x: number; y: number; id: number } | null>(null);
  const moved = useRef(false);
  return {
    onPointerDown: (e: React.PointerEvent) => { if (e.isPrimary) { from.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved.current = false; } },
    onPointerCancel: () => { from.current = null; moved.current = true; },
    onPointerUp: (e: React.PointerEvent) => {
      const f = from.current;
      from.current = null;
      if (!f || f.id !== e.pointerId) return;
      const dx = e.clientX - f.x, dy = e.clientY - f.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.4 * Math.abs(dy)) { moved.current = true; onStep(dx < 0 ? 1 : -1); }
      else if (Math.hypot(dx, dy) > 10) moved.current = true;
    },
    onClick: (e: React.MouseEvent) => { if (moved.current) { moved.current = false; e.preventDefault(); return; } onTap?.(e); },
  };
}

/**
 * Telefono con la scrivania 3D. La camera resta ferma sul quaderno; scorrendo in verticale le didascalie salgono
 * sotto il quaderno e, quando la didascalia di un lavoro raggiunge la linea di lettura, il quaderno gira alla sua
 * pagina (una sola pagina tra due lavori vicini, anche all'indietro). In fondo l'indice dei lavori: ogni nome apre
 * la sua prima pagina nel lettore. Un tocco sul quaderno apre il lavoro mostrato.
 * Mentre il lettore è aperto lo scroll non cambia il lavoro scelto.
 */
function NotebookFlowScene() {
  const page = useNbPage();
  const [reader, setReader] = useState(false);
  const [at, setAt] = useState(0);
  const blocks = useRef<(HTMLElement | null)[]>([]);
  const readerOpen = useRef(false);
  readerOpen.current = reader;
  const cur = notebook[page];
  const open = (wi: number) => { setAt(firstSheet(wi)); setReader(true); };

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      if (readerOpen.current || !stage.flow) return;
      const s = seg('quaderno'), i = SCENES.findIndex((x) => x.id === 'quaderno');
      if (!s || scrollY < s.start - innerHeight || scrollY > s.end + innerHeight) return;
      const edge = (stage.band[i] ?? 0) + GAP, line = edge + (innerHeight - edge) * 0.5;
      let p = 0;
      blocks.current.forEach((b, k) => { if (b && b.getBoundingClientRect().top <= line) p = k; });
      setNbPage(p);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(sync); };
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    sync();
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  // chiuso il lettore, il quaderno resta sul lavoro guardato: la pagina scorre fino alla sua didascalia
  // (la posizione di scroll e il quaderno restano d'accordo); se è lo stesso lavoro non si muove nulla
  const onClosed = (wi: number) => {
    const b = blocks.current[wi], i = SCENES.findIndex((x) => x.id === 'quaderno');
    if (!b || wi === pageAtScroll()) { dispatchEvent(new Event('scroll')); return; }
    const edge = (stage.band[i] ?? 0) + GAP, line = edge + (innerHeight - edge) * 0.5;
    const y = scrollY + b.getBoundingClientRect().top - (line - 12);
    setNbPage(wi);
    window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
  };
  /** il lavoro che la posizione di scroll mostrerebbe */
  const pageAtScroll = () => {
    const i = SCENES.findIndex((x) => x.id === 'quaderno');
    const edge = (stage.band[i] ?? 0) + GAP, line = edge + (innerHeight - edge) * 0.5;
    let p = 0;
    blocks.current.forEach((b, k) => { if (b && b.getBoundingClientRect().top <= line) p = k; });
    return p;
  };

  const win = (
    <button type="button" className="nbk__swipe winhit" onClick={() => open(nbPage())} aria-label={`Apri il quaderno: ${cur.title}`}>
      <span className="nbk__open" aria-hidden="true">Apri il quaderno <i>⤢</i></span>
    </button>
  );
  return (
    <Scene id="quaderno" label="Quaderno" className="nbk" win={win}>
      <div><SectionHead n="02" label="Lavori grafici" title="Il quaderno" /></div>
      {notebook.map((w, k) => (
        <div className={`nbk__work${k === page ? ' is-cur' : ''}`} key={w.id} ref={(el) => { blocks.current[k] = el; }} data-enter={k === 0 ? '' : undefined}>
          <p className="label"><span className="acc">{String(k + 1).padStart(2, '0')} / {String(notebook.length).padStart(2, '0')}</span></p>
          <h3>{w.title}</h3>
          <p className="nbk__what">{w.caption}</p>
        </div>
      ))}
      <nav className="nbk__index" aria-label="Indice del quaderno">
        <p className="label">Indice · ogni lavoro si apre dalla prima pagina</p>
        <ol>
          {notebook.map((w, k) => (
            <li key={w.id}>
              <button type="button" onClick={() => open(k)}>
                <span className="nbk__n" aria-hidden="true">{String(k + 1).padStart(2, '0')}</span>
                <span className="nbk__t"><b>{w.title}</b><small>{w.caption}</small></span>
                <span className="nbk__go" aria-hidden="true">→</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <NbReader open={reader} setOpen={setReader} at={at} setAt={setAt} onClosed={onClosed} />
    </Scene>
  );
}

/**
 * Lettore a schermo intero: carta e spirale, una pagina alla volta, testi in HTML e immagini originali.
 * Frecce, swipe e tasti ← → girano una pagina; i nomi dei lavori portano alla loro prima pagina.
 * Il contatore è quello del lavoro aperto. Chiudendo si torna allo stesso punto della pagina, con il focus.
 */
function NbReader({ open, setOpen, at, setAt, onClosed }: { open: boolean; setOpen: (v: boolean) => void; at: number; setAt: (n: number) => void; onClosed?: (work: number) => void }) {
  const [zoom, setZoom] = useState(false);
  const zoomRef = useRef(false), atRef = useRef(at);
  zoomRef.current = zoom; atRef.current = at;
  const ref = useOverlay(open, setOpen, {
    // Esc con l'immagine ingrandita: torna alla pagina, il lettore resta aperto
    onEscape: () => { if (!zoomRef.current) return false; setZoom(false); return true; },
    // chiuso il lettore, il quaderno resta sul lavoro guardato
    onClosed: () => onClosed?.(SHEETS[atRef.current]?.wi ?? 0),
  });
  const sh = SHEETS[at] ?? SHEETS[0];
  const w = notebook[sh.wi];
  const go = (d: 1 | -1) => {
    const t = at + d;
    if (t < 0 || t >= SHEETS.length) return;
    setAt(t);
  };
  useEffect(() => { setZoom(false); }, [at, open]);
  // un tocco fermo sull'immagine la apre ingrandibile; uno swipe gira pagina
  const swipe = useSwipe(go, (e) => { if ((e.target as Element).closest('.nbr__imgbtn')) setZoom(true); });
  // ← → girano pagina ovunque nel lettore (anche dopo aver scelto un lavoro), non con l'immagine ingrandita
  const onKey = (e: React.KeyboardEvent) => {
    if (zoom) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  const img = sh.shot !== undefined ? w.shots[sh.shot] : null;
  return createPortal(
    <dialog className="nbr" ref={ref} aria-labelledby="nbr-h" onKeyDown={onKey}>
      <div className="nbr__bar">
        <span className="label acc">Il quaderno</span>
        <button type="button" className="btn btn--ghost zdlg__x" onClick={() => setOpen(false)}>Chiudi <span aria-hidden="true">✕</span></button>
      </div>
      {notebook.length > 1 && (
        <div className="nbr__works" role="group" aria-label="Vai a un lavoro">
          {notebook.map((x, k) => (
            <button key={x.id} type="button" aria-pressed={k === sh.wi} onClick={() => setAt(firstSheet(k))}>{x.title}</button>
          ))}
        </div>
      )}
      <div className="nbr__paper" {...swipe}>
        <i className="nbr__rings" aria-hidden="true" />
        <div className="nbr__page" key={at}>
          <p className="nbr__client">{w.client}</p>
          <h2 id="nbr-h">{w.title}</h2>
          <h3>{sh.title}</h3>
          {img && (
            <button type="button" className="nbr__imgbtn" aria-label={`Ingrandisci l'immagine: ${img.alt}`}>
              <img className="nbr__img" src={img.src} alt={img.alt} width={img.w} height={img.h} decoding="async" draggable={false} />
              <span className="nbr__zoomhint" aria-hidden="true">⤢ Ingrandisci</span>
            </button>
          )}
          {sh.palette && (
            <ul className="nbr__palette">{w.colors.map((c) => <li key={c.hex}><i style={{ background: c.hex }} />{c.name}<span>{c.hex}</span></li>)}</ul>
          )}
          <p>{sh.text}</p>
          {sh.si === 0 && <p className="nbr__mine"><b>Il mio contributo</b> {w.contribution}</p>}
        </div>
      </div>
      <div className="nbr__nav">
        <button type="button" className="nbk__arrow" onClick={() => go(-1)} aria-disabled={at === 0} aria-label="Pagina precedente"><span aria-hidden="true">←</span></button>
        <p className="label" aria-live="polite">{w.title} · pagina {sh.si + 1} di {sh.n}</p>
        <button type="button" className="nbk__arrow" onClick={() => go(1)} aria-disabled={at === SHEETS.length - 1} aria-label="Pagina successiva"><span aria-hidden="true">→</span></button>
      </div>
      {zoom && img && (
        <div className="nbr__zoom">
          <div className="zdlg__bar">
            <span className="label acc">{w.title} · {sh.title}</span>
            <button type="button" className="btn btn--ghost zdlg__x" onClick={() => setZoom(false)} autoFocus>Torna alla pagina <span aria-hidden="true">✕</span></button>
          </div>
          <ZoomPane ratio={img.h / img.w} fit="contain" label={img.alt}>
            <img className="nbr__zimg" src={img.src} alt={img.alt} width={img.w} height={img.h} draggable={false} />
          </ZoomPane>
        </div>
      )}
    </dialog>, document.body);
}

function Notebook3d() {
  const [page, setPage] = useState(0);
  const [reader, setReader] = useState(false);
  const [at, setAt] = useState(0);
  const last = notebook.length - 1;
  useEffect(() => {
    const on = (e: Event) => setPage((e as CustomEvent<number>).detail);
    addEventListener('desk:nbpage', on);
    return () => removeEventListener('desk:nbpage', on);
  }, []);
  const go = (to: number, quick = false) => {
    if (to < 0 || to > last) return;
    const s = seg('quaderno');
    gsap.to(window, { scrollTo: { y: s.start + (s.end - s.start) * pageRest(to), autoKill: true }, duration: quick || prefersReduced() ? 0 : 0.9, ease: 'power2.inOut', onComplete: () => setPage(to) });
  };
  const openReader = () => { setAt(firstSheet(page)); setReader(true); };
  // chiuso il lettore, il quaderno resta aperto sul lavoro guardato
  // (salto diretto: il quaderno gira alla pagina mentre la camera segue, senza sfogliare quelle in mezzo)
  const onClosed = (wi: number) => { if (wi !== page) go(wi, true); };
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
      {/* il quaderno 3D sullo schermo (posizionato dalla regia 3D): un clic lo apre a schermo intero */}
      <button type="button" className="nbhit" onClick={openReader} tabIndex={-1} aria-hidden="true">
        <span className="nbhit__hint">⤢ Apri</span>
      </button>
      <div className="nbk__ctl" onKeyDown={onKey}>
        <button type="button" className="btn btn--ghost" onClick={() => go(page - 1)} aria-disabled={page === 0}>
          <span aria-hidden="true">←</span> Precedente
        </button>
        <p className="label" aria-hidden="true"><span className="acc">{String(page + 1).padStart(2, '0')}</span> / {String(notebook.length).padStart(2, '0')} · {cur.title}</p>
        <button type="button" className="btn btn--ghost" onClick={() => go(page + 1)} aria-disabled={page === last}>
          Successivo <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="btn btn--ghost nbk__openbtn" onClick={openReader}>
          Apri il quaderno <span aria-hidden="true">⤢</span>
        </button>
      </div>
      <p className="sr" aria-live="polite">{`${cur.title}, pagina ${page + 1} di ${notebook.length}`}</p>
      <NbReader open={reader} setOpen={setReader} at={at} setAt={setAt} onClosed={onClosed} />
    </>
  );
}

function NotebookFlat() {
  const mobile = useMedia('(max-width: 820px)');
  const [shown, setShown] = useState(0);
  // lettore a tutto schermo, come nella versione 3D: si apre sul lavoro mostrato, chiudendo si resta su quello guardato
  const [reader, setReader] = useState(false);
  const [at, setAt] = useState(0);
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
        <button type="button" className="btn btn--ghost nbk__openbtn" onClick={() => { setAt(firstSheet(shown)); setReader(true); }}>
          Apri il quaderno <span aria-hidden="true">⤢</span>
        </button>
      </div>
      <p className="sr" aria-live="polite">{`${cur.title}, pagina ${target + 1} di ${notebook.length}`}</p>
      <NbReader open={reader} setOpen={setReader} at={at} setAt={setAt} onClosed={(wi) => { if (wi !== shown) go(wi); }} />
    </>
  );
}
