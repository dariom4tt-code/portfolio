import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { darioflix, type DfItem } from '../../data/site';
import { Scene } from '../../scenes/Scene';
import { SectionHead } from './SectionHead';
import { useHas3d } from '../../lib/useHas3d';
import { useMedia } from '../../lib/useMedia';
import { FLOW_MQ, dfAt, dfCount, dfTarget, seg, stage, type DfPhase, type DfState } from '../../scenes/layout';
import { gsap, ScrollTrigger, prefersReduced } from '../../lib/gsap';
import { preloadReel, renderReel } from '../../lib/reel';
import { drawPuok, loadPuok, type PuokAssets } from '../../lib/puok';

/**
 * Darioflix (scena 02): i progetti in evidenza nel televisore della stanza, subito dopo Chi sono.
 * Tutto segue lo scroll, avanti e indietro, senza tempi: la TV si accende con un breve disturbo, compare il logo
 * grande (con "HDMI" in alto a sinistra, che sparisce prima che il logo si riduca nell'angolo), poi il catalogo
 * 2 × 2 e i quattro progetti uno dopo l'altro. Nell'ultimo 35 % dei primi tre il riquadro "Prossimo progetto"
 * conta 3, 2, 1; un clic lo anticipa. Il videoregistratore resta in standby.
 *  - desktop: TV a sinistra, testo del progetto a destra su fondo scuro
 *  - telefono: TV nella fascia in alto, i testi dei progetti scorrono sotto senza coprire lo schermo
 *  - senza 3D (o con movimento ridotto): una TV disegnata con il catalogo e le quattro schede una sotto l'altra
 * Lo schermo è HTML appoggiato sul vetro della TV 3D (lo posiziona la scrivania): 4:3, il contenuto 16:9 con le
 * bande nere. Per i trailer: DfItem.trailer, scorso con lo scroll (currentTime), mai riprodotto a tempo.
 * Reflecto: DfItem.reel, la prova virtuale a scatti guidata dal progresso del progetto (lib/reel.ts).
 * PUOK: DfItem.drawn, il trailer disegnato su canvas con lo stesso progresso (lib/puok.ts).
 */
const items = darioflix.items;
const N = items.length;
const pad = (n: number) => String(n).padStart(2, '0');
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const smooth = (v: number) => v * v * (3 - 2 * v);

export function Darioflix() {
  const has3d = useHas3d();
  const flow = useMedia(FLOW_MQ);
  return has3d ? <DfLive flow={flow} /> : <DfFlat />;
}

/** scorrimento verso un punto della scena (catalogo = 0, progetto n), poi il focus dove serve */
function goTo(n: number, then?: () => void) {
  const y = dfTarget(n);
  if (prefersReduced() || Math.abs(scrollY - y) < 4) {
    window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
    requestAnimationFrame(() => then?.());
    return;
  }
  gsap.to(window, { scrollTo: { y, autoKill: true }, duration: 0.8, ease: 'power2.inOut', onComplete: then });
}

/** variabili dello schermo durante l'accensione (continue: si scrivono nel DOM, senza ridisegnare React) */
function paint(el: HTMLElement, s: DfState) {
  const intro = s.phase === 'intro', k = s.k;
  const v = {
    '--bg': s.phase === 'pre' ? 0 : intro ? range(k, 0.1, 0.22) : 1,
    // logo: compare grande al centro, si avvicina appena, poi si riduce e va nell'angolo in alto a sinistra
    '--lo': s.phase === 'pre' || s.phase === 'item' ? 0 : intro ? range(k, 0.14, 0.26) : 1,
    '--m': intro ? 1 - smooth(range(k, 0.78, 0.97)) : 0,
    '--z': 0.87 + 0.13 * range(k, 0.14, 0.7),
    // HDMI solo con il logo grande: sparisce prima che il logo cominci a ridursi
    '--hd': intro && k >= 0.14 && k < 0.74 ? 1 : 0,
    '--en': intro ? range(k, 0.3, 0.4) * (1 - range(k, 0.66, 0.74)) : 0,
    '--ho': intro ? range(k, 0.92, 1) : s.phase === 'cat' ? 1 : 0,
  };
  for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x.toFixed(3));
}

interface Disc { phase: DfPhase; n: number; count: number }
/** stato della scena dallo scroll: le parti discrete in React, le continue nel DOM */
function useDf(screen: React.RefObject<HTMLDivElement | null>) {
  const [st, setSt] = useState<Disc>({ phase: 'pre', n: 0, count: 0 });
  const [near, setNear] = useState(false);
  const [reels, setReels] = useState<Record<number, boolean>>({});
  const [puok, setPuok] = useState<PuokAssets | null>(null);
  useEffect(() => {
    let raf = 0, last = '', f = -1, reelAsked = false, puokAsked = false, alive = true;
    const askReels = () => items.forEach((it, i) => it.reel && preloadReel(it.reel).then((ok) => ok && setReels((r) => ({ ...r, [i]: true }))));
    const tick = () => {
      raf = 0;
      const s = dfAt(scrollY), c = dfCount(s);
      if (screen.current) paint(screen.current, s);
      const key = `${s.phase}|${s.n}|${c}`;
      if (key !== last) { last = key; setSt({ phase: s.phase, n: s.n, count: c }); }
      // le immagini del catalogo si caricano mentre si legge Chi sono, non con la prima schermata
      const p = seg('profilo');
      if (p && scrollY > p.start - innerHeight) {
        setNear(true);
        // trailer di PUOK: materiali e font mentre ci si avvicina (prima resta la copertina)
        if (!puokAsked && items.some((x) => x.drawn)) { puokAsked = true; void loadPuok().then((a) => { if (alive && a) setPuok(a); }); }
      }
      // prova virtuale (Reflecto): immagini pronte prima del progetto; gli scatti seguono il progresso del progetto
      if (s.phase !== 'pre' && !reelAsked) { reelAsked = true; askReels(); }
      const reel = s.phase === 'item' ? items[s.n - 1].reel : undefined;
      const rr = reel && screen.current?.querySelector<HTMLElement>('.dfreel');
      if (reel && rr) renderReel(rr, reel, s.f, stage.flow);
      // trailer disegnato (PUOK): si ridisegna solo quando cambia il progresso
      const cv = s.phase === 'item' && items[s.n - 1].drawn ? screen.current?.querySelector<HTMLCanvasElement>('.dfpuok') : null;
      if (cv) paintPuok(cv, s.f);
      // trailer (quando ci sarà): il fotogramma segue lo scroll del progetto
      if (s.phase === 'item' && s.f !== f) {
        f = s.f;
        const v = screen.current?.querySelector<HTMLVideoElement>('.dfscreen__still video');
        if (v && v.duration) v.currentTime = Math.min(v.duration - 0.05, f * v.duration);
      }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    ScrollTrigger.addEventListener('refresh', on);
    tick();
    return () => { alive = false; cancelAnimationFrame(raf); removeEventListener('scroll', on); removeEventListener('resize', on); ScrollTrigger.removeEventListener('refresh', on); };
  }, [screen]);
  return { st, near, reels, puok };
}

function DfScreen({ st, near, reels, puok, screen, onPick, desk }: { st: Disc; near: boolean; reels: Record<number, boolean>; puok: PuokAssets | null; screen: React.RefObject<HTMLDivElement | null>; onPick: (n: number) => void; desk: boolean }) {
  const it = st.phase === 'item' ? items[st.n - 1] : null;
  const up = st.count ? items[st.n] : null;
  return (
    <div className="dfscreen" ref={screen} data-phase={st.phase} data-item={it?.id}>
      <div className="dfscreen__bg" aria-hidden="true" />
      <span className="dfscreen__hdmi" aria-hidden="true">HDMI</span>
      <b className="dfscreen__enter" aria-hidden="true">↓ Scorri per continuare</b>
      <img className="dfscreen__logo" src={darioflix.logo.src} alt="Darioflix" width={darioflix.logo.w} height={darioflix.logo.h} decoding="async" />
      <div className="dfscreen__home" inert={st.phase !== 'cat'}>
        <h2 className="dfscreen__title" tabIndex={-1} data-scene-title={desk ? '' : undefined}>{darioflix.title}</h2>
        <ul className="dfscreen__grid">
          {items.map((x, i) => (
            <li key={x.id}>
              <button type="button" onClick={() => onPick(i + 1)} aria-label={`${pad(i + 1)} · ${x.title}: apri il progetto`}>
                {near && <img src={x.poster} srcSet={x.posterSet} sizes="(max-width: 820px) 40vw, 18vw" alt="" width={640} height={360} decoding="async" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {it && <DfStill item={it} reel={!!reels[st.n - 1]} puok={puok} />}
      {it && <p className="dfscreen__osd" aria-hidden="true">{pad(st.n)} / {pad(N)}</p>}
      {up && (
        <button type="button" className="dfscreen__next" onClick={() => onPick(st.n + 1)} aria-label={`Prossimo progetto: ${up.title}`}>
          <span><small>Prossimo progetto</small><span className="dfscreen__up">{up.title}</span></span>
          <span className="dfscreen__digit" aria-hidden="true">{st.count}</span>
        </button>
      )}
    </div>
  );
}

/** contenuto del progetto nella TV: fotogramma (o trailer, o prova virtuale) 16:9 intero, con le bande nere */
function DfStill({ item, reel, puok }: { item: DfItem; reel: boolean; puok: PuokAssets | null }) {
  if (item.drawn === 'puok' && puok) {
    return (
      <div className="dfscreen__still dfscreen__still--drawn" aria-hidden="true">
        <PuokCanvas assets={puok} />
      </div>
    );
  }
  if (item.reel && reel) {
    return (
      <div className="dfscreen__still dfscreen__still--reel" aria-hidden="true">
        <Reel item={item} at={() => dfAt(scrollY).f} even={stage.flow} />
      </div>
    );
  }
  return (
    <div className="dfscreen__still" aria-hidden="true">
      {item.trailer
        ? <video src={item.trailer.src} muted playsInline preload="auto" poster={item.still} />
        : <img src={item.still} alt="" decoding="async" />}
    </div>
  );
}

/** fotogramma del trailer di PUOK per un progresso (lo stesso progresso, nessun disegno) */
const puokDone = new WeakMap<HTMLCanvasElement, number>();
let puokArt: PuokAssets | null = null;
function paintPuok(cv: HTMLCanvasElement, p: number) {
  const ctx = puokArt && cv.width ? cv.getContext('2d') : null;
  if (!ctx || puokDone.get(cv) === p) return;
  puokDone.set(cv, p);
  drawPuok(ctx, puokArt!, p);
}
/** trailer di PUOK nel vetro: canvas 1280 × 720 (16:9), disegnato subito alla posizione corrente; smontato, si libera */
function PuokCanvas({ assets }: { assets: PuokAssets }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = cv.current;
    if (!el) return;
    puokArt = assets;
    paintPuok(el, dfAt(scrollY).f);
    return () => { puokDone.delete(el); el.width = 0; el.height = 0; };
  }, [assets]);
  return <canvas className="dfpuok" ref={cv} width={1280} height={720} />;
}

/**
 * Prova virtuale: gli strati di struttura.html (pacchetto Reflecto) nello stesso ordine. Copertina; foto intera;
 * i look sopra, ritagliati su abiti, scarpe e miniature (persona, viso riflesso e stanza restano quelli di base).
 * at(): il progresso da mostrare appena montata (poi lo aggiorna la scena, o i comandi nella versione semplice).
 */
function Reel({ item, at, label, even }: { item: DfItem; at: () => number; label?: boolean; even?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const reel = item.reel!;
  useLayoutEffect(() => { if (root.current) renderReel(root.current, reel, at(), even); });
  return (
    <div className="dfreel" ref={root} data-look="cover" role={label ? 'img' : undefined} aria-label={label ? reel.label : undefined}>
      <img data-layer="cover" src={item.still} alt="" decoding="async" />
      <img data-layer="base" src={reel.base} alt="" decoding="async" />
      {reel.looks.map((l) => <img key={l.id} data-layer={l.id} className="dfreel__look" style={{ clipPath: reel.clip }} src={l.src} alt="" decoding="async" />)}
    </div>
  );
}

/** versione semplice (senza 3D o con movimento ridotto): la prova virtuale con comandi a mano e da tastiera */
function ReelManual({ item }: { item: DfItem }) {
  const reel = item.reel!;
  // la chiusura è di nuovo la copertina: i comandi sono i primi cinque passi
  const steps = reel.steps.slice(0, -1);
  const [i, setI] = useState(0);
  const [ok, setOk] = useState(false);
  useEffect(() => { let on = true; preloadReel(reel).then((v) => on && setOk(v)); return () => { on = false; }; }, [reel]);
  return (
    <div className="dfflat__reel">
      <figure className="dfflat__still">
        {ok ? <Reel item={item} at={() => steps[i][0]} label /> : <img src={item.still} alt="" width={1280} height={720} loading="lazy" decoding="async" />}
      </figure>
      {ok && (
        <div className="dfflat__steps" role="group" aria-label="Prova virtuale di Reflecto">
          {steps.map(([, , name], j) => (
            <button key={name} type="button" className="btn btn--ghost" aria-pressed={i === j} onClick={() => setI(j)}>{name}</button>
          ))}
        </div>
      )}
    </div>
  );
}

/** testi e collegamenti di un progetto (gli stessi del sito: titolo, idea, contributo, demo, approfondimento) */
function DfCopy({ it, n, onGo, tag }: { it: DfItem; n: number; onGo?: (n: number) => void; tag: React.ReactNode }) {
  return (
    <>
      <p className="label">{tag}</p>
      <h3 className="dfx__title" id={`df-${it.id}`} tabIndex={-1}>{it.title}</h3>
      <p className="dfx__sub">{it.sub}</p>
      <p className="label acc dfx__k">L'idea</p>
      <p className="dfx__text">{it.idea}</p>
      <p className="label acc dfx__k">{it.roleLabel}</p>
      <p className="dfx__text">{it.role}</p>
      {(it.project || it.links.length > 0) && (
        <p className="dfx__links">
          {it.links.map((l) => <a key={l.url} className="btn btn--fill" href={l.url} target="_blank" rel="noopener">{l.label} <span aria-hidden="true">↗</span></a>)}
          {it.project && <a className="btn btn--ghost" href={`#${it.id}`}>Approfondisci il caso</a>}
        </p>
      )}
      {onGo && (
        <nav className="dfx__nav" aria-label={`Progetti in evidenza, progetto ${n} di ${N}`}>
          <button type="button" className="btn btn--ghost" onClick={() => onGo(0)}>Catalogo</button>
          {n > 1 && <button type="button" className="btn btn--ghost" onClick={() => onGo(n - 1)} aria-label="Progetto precedente">←</button>}
          {n < N
            ? <button type="button" className="btn" onClick={() => onGo(n + 1)}>Successivo <span aria-hidden="true">→</span></button>
            : <button type="button" className="btn" onClick={() => onGo(1)}>Rivedi <span aria-hidden="true">↻</span></button>}
        </nav>
      )}
    </>
  );
}

/** con la scrivania 3D: lo schermo sulla TV e i testi (a destra sul desktop, sotto la fascia sul telefono) */
function DfLive({ flow }: { flow: boolean }) {
  const screen = useRef<HTMLDivElement>(null);
  const { st, near, reels, puok } = useDf(screen);
  const side = useRef<HTMLDivElement>(null);
  const prev = useRef(st.n);

  // arrivati: il focus sul titolo del progetto (per chi usa la tastiera); il catalogo sul suo titolo
  // (sul desktop il testo del progetto compare ed entra un istante dopo l'arrivo: si riprova per qualche fotogramma)
  const focusOn = (n: number) => () => {
    let tries = 40;
    const go = () => {
      const el = n ? document.querySelector<HTMLElement>(`.dfx__side #df-${items[n - 1].id}, .dfx__item #df-${items[n - 1].id}`) : screen.current?.querySelector<HTMLElement>('.dfscreen__title');
      el?.focus({ preventScroll: true });
      if (document.activeElement !== el && tries-- > 0) requestAnimationFrame(go);
    };
    go();
  };
  const go = (n: number) => goTo(n, focusOn(n));

  // desktop: cambiando progetto il testo entra di lato
  useLayoutEffect(() => {
    if (flow || prev.current === st.n) return;
    const dir = st.n > prev.current ? 1 : -1;
    prev.current = st.n;
    if (st.n && side.current && !prefersReduced()) {
      gsap.fromTo(side.current.children, { autoAlpha: 0, x: 24 * dir }, { autoAlpha: 1, x: 0, duration: 0.45, stagger: 0.03, ease: 'power2.out', overwrite: true });
    }
  }, [st.n, flow]);

  // telefono: i tratti dei progetti (e la prova di Reflecto) si misurano sul testo; se un blocco cambia altezza
  // (testo modificato, caratteri, rotazione) si rimisura la pagina, una volta per gruppo di modifiche
  const flowRoot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sc = flowRoot.current?.closest('.scene');
    if (!flow || !sc) return;
    let t = 0, first = true;
    const ro = new ResizeObserver(() => {
      if (first) { first = false; return; }
      later();
    });
    const blocks = sc.querySelectorAll('.dfx__item, .dfx__lead');
    blocks.forEach((el) => ro.observe(el));
    // testo cambiato senza che il blocco cambi altezza (le schede hanno un'altezza minima): i comandi si spostano
    const later = () => { clearTimeout(t); t = window.setTimeout(() => requestAnimationFrame(() => ScrollTrigger.refresh()), 80); };
    const mo = new MutationObserver(later);
    blocks.forEach((el) => mo.observe(el, { childList: true, characterData: true, subtree: true }));
    return () => { clearTimeout(t); ro.disconnect(); mo.disconnect(); };
  }, [flow]);

  const over = <DfScreen st={st} near={near} reels={reels} puok={puok} screen={screen} onPick={go} desk={!flow} />;

  if (flow) {
    return (
      <Scene id="darioflix" label="Progetti in evidenza" className="dfx" over={over}>
        <div className="dfx__lead" ref={flowRoot}>
          <SectionHead n="02" label="Progetti in evidenza" title="Darioflix" sub="Quattro progetti, uno alla volta nel televisore" />
        </div>
        {items.map((it, i) => (
          <article key={it.id} className={`dfx__item${i === N - 1 ? ' dfx__item--last' : ''}${st.phase === 'item' && st.n === i + 1 ? ' is-on' : ''}`} aria-labelledby={`df-${it.id}`}>
            <DfCopy it={it} n={i + 1} onGo={go} tag={<><span className="acc">{pad(i + 1)}</span> / {pad(N)} · Progetti in evidenza</>} />
          </article>
        ))}
      </Scene>
    );
  }
  const it = st.phase === 'item' ? items[st.n - 1] : null;
  return (
    <Scene id="darioflix" label="Progetti in evidenza" className="dfx" over={over}>
      <div className={`dfx__side${it ? ' is-on' : ''}`} ref={side} inert={!it} aria-live="polite">
        {it && <DfCopy it={it} n={st.n} onGo={go} tag={<><span className="acc">02</span> / Progetti in evidenza</>} />}
      </div>
    </Scene>
  );
}

/**
 * Senza 3D (o con movimento ridotto): una TV disegnata con il catalogo; le schede dei quattro progetti sotto,
 * ognuna con il suo fotogramma 16:9. Le locandine portano alla scheda.
 */
function DfFlat() {
  const root = useRef<HTMLElement>(null);
  const goEl = (el: HTMLElement | null, focus?: HTMLElement | null) => {
    if (!el) return;
    const s = seg('darioflix'), c = el.closest('.scene__content') as HTMLElement | null, sec = root.current;
    if (!stage.flow && !prefersReduced() && s && c && sec) {
      // desktop senza 3D: la scena è ferma e il contenuto scorre con lo scroll (Stage): si calcola dove arriva la scheda
      const over = Math.max(1, c.scrollHeight - sec.clientHeight);
      const want = Math.min(over, Math.max(0, el.offsetTop - 80));
      const a = s.start + stage.vh * 0.05, b = s.end - stage.vh * 0.05;
      window.scrollTo({ top: Math.round(a + (want / over) * (b - a)), behavior: 'instant' as ScrollBehavior });
    } else {
      el.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
    }
    focus?.focus({ preventScroll: true });
  };
  return (
    <Scene id="darioflix" label="Progetti in evidenza" className="dfx dfx--flat" ref={root}>
      <SectionHead n="02" label="Progetti in evidenza" title="Darioflix" sub="Quattro progetti in evidenza" />
      <figure className="vflat dfflat" data-enter>
        <div className="vflat__glass dfflat__glass">
          <img className="dfflat__logo" src={darioflix.logo.src} alt="Darioflix" width={darioflix.logo.w} height={darioflix.logo.h} decoding="async" />
          <p className="dfflat__title">{darioflix.title}</p>
          <ul className="dfscreen__grid dfflat__grid">
            {items.map((x, i) => (
              <li key={x.id}>
                <button type="button" aria-label={`${pad(i + 1)} · ${x.title}: vai al progetto`}
                  onClick={() => goEl(document.getElementById(`dff-${x.id}`), document.getElementById(`df-${x.id}`))}>
                  <img src={x.poster} srcSet={x.posterSet} sizes="(max-width: 820px) 40vw, 300px" alt="" width={640} height={360} loading="lazy" decoding="async" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </figure>
      {items.map((it, i) => (
        <article key={it.id} id={`dff-${it.id}`} className="dfx__item dfx__item--flat" aria-labelledby={`df-${it.id}`}>
          {it.reel
            ? <ReelManual item={it} />
            : <figure className="dfflat__still"><img src={it.still} alt="" width={1280} height={720} loading="lazy" decoding="async" /></figure>}
          <div>
            <DfCopy it={it} n={i + 1} tag={<><span className="acc">{pad(i + 1)}</span> / {pad(N)} · Progetti in evidenza</>} />
          </div>
        </article>
      ))}
    </Scene>
  );
}
