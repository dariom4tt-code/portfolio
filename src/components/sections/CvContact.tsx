import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { tools, cv, documents, person } from '../../data/site';
import { variantB } from '../../lib/variant';
import { spots, BOARD } from '../../desk/board';
import { Scene } from '../../scenes/Scene';
import { useHas3d, useFlat } from '../../lib/useHas3d';
import { useOverlay } from '../../lib/useOverlay';
import { SectionHead } from './SectionHead';

/**
 * Curriculum (scena 05). Con la scrivania 3D il monitor si accende in modo testo: al prompt la sequenza
 * "dariomatteucci.exe non trovato. Chi è Dario Matteucci?" e il comando "apri complici_digitali", digitati con lo
 * scroll; poi nome, conteggio e CARICAMENTO. La barra avanza durante la lettura del CV e a monitor libero arriva a
 * 100 %: subito "I MIEI COMPLICI DIGITALI", una categoria alla volta. Sotto il monitor una didascalia HTML.
 * L'elenco completo dei programmi resta nella pagina (lettori di schermo; visibile senza 3D e con movimento ridotto).
 */
export function CvScene() {
  const has3d = useHas3d();
  const prop = useToolTexts();
  return (
    <Scene id="cv" label="Curriculum" className="cvs" after={has3d}>
      <SectionHead n="05" label="Indagine · il profilo" title="Curriculum" />
      <div className="cvs__grid">
        <div className="cv" data-enter>
          <div><h3 className="label acc">Esperienze</h3><dl>{cv.experience.map((e) => <div key={e.where}><dt>{e.when}</dt><dd><b>{e.where}</b> {e.desc}</dd></div>)}</dl></div>
          <div><h3 className="label acc">Formazione</h3><dl>{cv.education.map((e) => <div key={e.what}><dt>{e.when}</dt><dd>{e.what}</dd></div>)}</dl></div>
          <div><h3 className="label acc">Lingue</h3><p>{cv.languages}</p></div>
          {(documents.cvPdf || documents.portfolioPdf) && (
            <p className="case__links">
              {documents.cvPdf && <a className="btn btn--fill" href={documents.cvPdf} download>Scarica CV</a>}
              {documents.portfolioPdf && <a className="btn" href={documents.portfolioPdf} download>Portfolio (PDF)</a>}
            </p>
          )}
        </div>
        <div className={`tools${has3d ? ' tools--3d' : ''}`} id="strumenti" data-enter>
          <h3 className="label acc">I miei complici digitali</h3>
          {tools.map((g) => (
            <div key={g.group}>
              <h4 className="label">{g.group}</h4>
              <ul>{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
              {prop?.[g.group] ? <p className="tools__proof">{prop[g.group]}</p> : <p className="tools__proof"><b>{g.proof.what}</b> · {g.proof.text}</p>}
            </div>
          ))}
        </div>
      </div>
      {has3d && <ToolCaption />}
    </Scene>
  );
}

/** didascalia sotto il monitor: la categoria sullo schermo e una prova concreta (posizione e visibilità dalla regia 3D) */
/** variante di anteprima: una frase proposta per categoria (caricata solo lì) */
function useToolTexts() {
  const [t, setT] = useState<Record<string, string> | null>(null);
  useEffect(() => { if (variantB) void import('../../data/proposte').then((m) => setT(m.toolTexts)); }, []);
  return t;
}

function ToolCaption() {
  const [g, setG] = useState(0);
  const prop = useToolTexts();
  useEffect(() => {
    const on = (e: Event) => setG(Math.max(0, Math.min(tools.length - 1, (e as CustomEvent<number>).detail)));
    addEventListener('desk:tool', on);
    return () => removeEventListener('desk:tool', on);
  }, []);
  const t = tools[g];
  return createPortal(
    <div className="cvcap" aria-hidden="true">
      <p className="cvcap__g"><span>{String(g + 1).padStart(2, '0')} / {String(tools.length).padStart(2, '0')}</span> {t.group}</p>
      {/* variante: titolo della categoria e un solo testo, senza l'etichetta del caso */}
      {prop?.[t.group] ? <p className="cvcap__p">{prop[t.group]}</p> : <p className="cvcap__p"><b>{t.proof.what}</b> · {t.proof.text}</p>}
    </div>, document.body);
}

/** zone cliccabili sopra la bacheca: doppioni dei link del testo, solo per il puntatore */
function BoardSpots() {
  return (
    <>
      {spots().map((s) => (
        <a key={s.href + s.label} className="boardhit__spot" href={s.href} tabIndex={-1} aria-hidden="true"
          {...(s.ext ? { target: '_blank', rel: 'noopener' } : {})}
          style={{ left: `${s.l * 100}%`, top: `${s.t * 100}%`, width: `${s.w * 100}%`, height: `${s.h * 100}%` }} />
      ))}
    </>
  );
}

/** la bacheca disegnata una volta come immagine (versione senza 3D e ingrandimento) */
function useBoardImage(on = true) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!on || src) return;
    let off = false;
    void import('../../desk/textures').then((m) => m.boardTexture()).then((c) => { if (!off) setSrc(c.toDataURL('image/webp', 0.86)); });
    return () => { off = true; };
  }, [on, src]);
  return src;
}

/** versione senza 3D: la stessa bacheca, disegnata una volta come immagine */
function FlatBoard() {
  const src = useBoardImage();
  return (
    <div className="bflat" data-enter>
      {src ? <img src={src} alt="" width={BOARD.w} height={BOARD.h} /> : <div className="bflat__ph" />}
      <BoardSpots />
    </div>
  );
}

/**
 * Vista ingrandibile della bacheca: due dita (o + e −, o doppio tocco) per ingrandire, un dito per spostarsi.
 * Le zone cliccabili si attivano solo qui, con un tocco fermo; trascinando non si apre nulla.
 */
function ZoomView({ src }: { src: string | null }) {
  const vp = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const st = useRef({ s: 1, x: 0, y: 0 });
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ d: number; s: number; moved: boolean; lx: number; ly: number } | null>(null);
  const dragged = useRef(false);
  const [scale, setScale] = useState(1);
  const ratio = BOARD.h / BOARD.w;

  const apply = () => {
    const v = vp.current, el = inner.current;
    if (!v || !el) return;
    const W = v.clientWidth, H = v.clientHeight, t = st.current;
    const cw = W * t.s, ch = W * ratio * t.s;
    t.x = cw <= W ? (W - cw) / 2 : Math.min(0, Math.max(W - cw, t.x));
    t.y = ch <= H ? (H - ch) / 2 : Math.min(0, Math.max(H - ch, t.y));
    el.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.s})`;
    setScale(t.s);
  };
  const zoomAt = (ns: number, cx?: number, cy?: number) => {
    const v = vp.current;
    if (!v) return;
    const t = st.current, n = Math.min(4, Math.max(1, ns));
    const px = cx ?? v.clientWidth / 2, py = cy ?? v.clientHeight / 2;
    t.x = px - (px - t.x) * (n / t.s); t.y = py - (py - t.y) * (n / t.s); t.s = n;
    apply();
  };
  useEffect(() => {
    apply();
    const v = vp.current;
    if (!v) return;
    const ro = new ResizeObserver(apply);
    ro.observe(v);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const local = (e: React.PointerEvent) => { const r = vp.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const onDown = (e: React.PointerEvent) => {
    pts.current.set(e.pointerId, local(e));
    const p = [...pts.current.values()];
    dragged.current = false;
    gesture.current = { d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0, s: st.current.s, moved: false, lx: p[0].x, ly: p[0].y };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!pts.current.has(e.pointerId) || !gesture.current) return;
    const before = pts.current.get(e.pointerId)!, now = local(e);
    pts.current.set(e.pointerId, now);
    const g = gesture.current, p = [...pts.current.values()];
    if (p.length > 1) {
      const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (!g.d) g.d = d;
      dragged.current = true;
      zoomAt(g.s * (d / g.d), (p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2);
      return;
    }
    if (!g.moved && Math.hypot(now.x - g.lx, now.y - g.ly) < 6) return;
    if (!g.moved) { g.moved = true; dragged.current = true; vp.current?.setPointerCapture(e.pointerId); }
    st.current.x += now.x - before.x; st.current.y += now.y - before.y;
    apply();
  };
  const onUp = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId);
    if (pts.current.size === 0) gesture.current = null;
    else { const p = [...pts.current.values()][0]; gesture.current = { d: 0, s: st.current.s, moved: true, lx: p.x, ly: p.y }; }
  };
  const lastTap = useRef(0);
  const onClickCapture = (e: React.MouseEvent) => {
    if (dragged.current) { e.preventDefault(); e.stopPropagation(); dragged.current = false; return; }
    if ((e.target as Element).closest('a')) return;
    // doppio tocco: ingrandisce lì, o torna alla vista intera
    const now = performance.now();
    if (now - lastTap.current < 320) { const r = vp.current!.getBoundingClientRect(); zoomAt(st.current.s > 1.2 ? 1 : 2.4, e.clientX - r.left, e.clientY - r.top); lastTap.current = 0; }
    else lastTap.current = now;
  };
  return (
    <>
      <div className="zv" ref={vp} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClickCapture={onClickCapture}>
        <div className="zv__in" ref={inner}>
          {src ? <img className="zdlg__img zdlg__img--board" src={src} alt="Bacheca dell'indagine: chi c'è dietro i progetti, con i lavori collegati da fili rossi" width={BOARD.w} height={BOARD.h} draggable={false} />
            : <div className="bflat__ph" style={{ aspectRatio: `${BOARD.w}/${BOARD.h}` }} />}
          <BoardSpots />
        </div>
      </div>
      <div className="zv__ctl">
        <button type="button" className="nbk__arrow" onClick={() => zoomAt(st.current.s / 1.5)} disabled={scale <= 1} aria-label="Riduci"><span aria-hidden="true">−</span></button>
        <button type="button" className="btn btn--ghost" onClick={() => zoomAt(1)} disabled={scale <= 1}>Vista intera</button>
        <button type="button" className="nbk__arrow" onClick={() => zoomAt(st.current.s * 1.5)} disabled={scale >= 4} aria-label="Ingrandisci"><span aria-hidden="true">+</span></button>
      </div>
    </>
  );
}

/**
 * Finale: la bacheca dell'indagine sul muro dietro la scrivania ("chi c'è dietro i progetti?"),
 * con i progetti collegati al responsabile dai fili rossi.
 * Mail e profili restano link veri nella pagina, sempre raggiungibili. Desktop: sulla bacheca le stesse voci sono
 * cliccabili col mouse. Telefono: la bacheca nella finestra è un comando che apre la vista ingrandibile.
 */
export function Contact() {
  const has3d = useHas3d(), flat = useFlat();
  const { linkedin, linktree } = person.links;
  const [zoom, setZoom] = useState(false);
  const dlg = useOverlay(zoom, setZoom);
  const src = useBoardImage(zoom);
  const win = has3d ? (
    <button type="button" className="board__open winhit" onClick={() => setZoom(true)} aria-label="Ingrandisci la bacheca dell'indagine">
      <span className="board__icon" aria-hidden="true">⤢</span>
    </button>
  ) : null;
  return (
    <Scene id="contatti" label="Contatti" className="contact" win={win}>
      <SectionHead n="06" label="Contatti" title="Parliamone" />
      <p className="contact__ask" data-enter>Scrivimi</p>
      <a className="contact__mail" href={`mailto:${person.email}`} data-enter>{person.email}</a>
      {linkedin && (
        <p className="contact__more" data-enter>
          <a className="contact__li" href={linkedin} target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M6.5 10v7.5M6.5 6.6v.1M10.5 17.5V10m0 3.2c0-1.9 1.2-3.3 3-3.3s2.8 1.2 2.8 3.2v4.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            LinkedIn <span aria-hidden="true">↗</span>
          </a>
        </p>
      )}
      {flat && <FlatBoard />}
      <footer className="contact__foot">
        <span className="label">{person.name}</span>
        {linktree && <a href={linktree} target="_blank" rel="noopener">Linktree <span aria-hidden="true">↗</span></a>}
        <a href="#top">Torna su <span aria-hidden="true">↑</span></a>
      </footer>
      {has3d && <div className="boardhit"><BoardSpots /></div>}
      {createPortal(
        <dialog className="zdlg zdlg--board" ref={dlg} aria-label="La bacheca dell'indagine">
          <div className="zdlg__bar">
            <span className="label acc">La bacheca</span>
            <button type="button" className="btn btn--ghost zdlg__x" onClick={() => setZoom(false)}>Chiudi <span aria-hidden="true">✕</span></button>
          </div>
          {zoom && <ZoomView src={src} />}
        </dialog>, document.body)}
    </Scene>
  );
}
