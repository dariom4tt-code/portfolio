import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { projects, projectOrder, projectById, dfIds, type Project } from '../../data/site';
import { gsap, MQ, prefersReduced } from '../../lib/gsap';
import { Scene } from '../../scenes/Scene';
import { seg, stage, SCENES, GAP, projectAt, projectY } from '../../scenes/layout';
import { onProjectRequest, caseShown } from '../../scenes/nav';
import { hasCase } from '../../data/cases';
import { CaseStudy } from './CaseStudy';
import { SectionHead } from './SectionHead';
import { ProjectCase } from './ProjectCase';
import { useHas3d } from '../../lib/useHas3d';

const pad = (n: number) => String(n).padStart(2, '0');
const order = projectOrder;

/** copertina disegnata (stessa della custodia 3D), mostrata quando la scrivania 3D non c'è.
 *  Il disegno delle texture si carica solo qui (import differito): non pesa sul primo caricamento */
function FlatCover({ p }: { p: Project }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    void import('../../desk/textures').then((m) => m.projectCover(p)).then((c) => { if (on) setSrc(c.toDataURL('image/webp', 0.86)); });
    return () => { on = false; };
  }, [p]);
  return src ? <img src={src} alt="" width={540} height={760} /> : <div className="pflat__ph" />;
}

/**
 * Progetti: una lista sola (nomi e competenze), su telefono e su desktop, con il DVD del progetto in evidenza.
 *  - telefono: il DVD nella fascia in alto, le righe scorrono sotto; la riga attiva è la prima sotto il DVD
 *  - desktop: la lista a sinistra, il DVD a destra (scrivania 3D, o copertina disegnata senza 3D); lo scroll della
 *    scena mette in primo piano un progetto dopo l'altro, dal primo all'ultimo, anche tornando indietro
 *  - il passaggio del mouse e il focus da tastiera scelgono la copertina senza muovere la pagina; clic o Invio apre il caso
 * Il caso si apre nel pannello dettagli: Escape, ritorno del focus, link diretto (#viva…), Indietro/Avanti.
 */
export function Projects() {
  const [sel, setSel] = useState(order[0].id);
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const caseRef = useRef<HTMLDivElement>(null);
  const has3d = useHas3d();
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const prevSel = useRef(sel);
  const p = projectById(sel)!;

  // la custodia 3D scelta esce dalla pila e si gira verso la camera
  useEffect(() => { dispatchEvent(new CustomEvent('desk:dvd', { detail: sel })); }, [sel]);

  const openRef = useRef(open);
  openRef.current = open;
  const edge = () => (stage.band[SCENES.findIndex((x) => x.id === 'progetti')] ?? 0) + GAP;
  /** ultimo scroll: le righe che passano sotto un puntatore fermo non cambiano la scelta */
  const lastScroll = useRef(0);
  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      if (openRef.current) return;
      const s = seg('progetti');
      if (!s || scrollY < s.start - innerHeight || scrollY > s.end + innerHeight) return;
      if (stage.flow) {
        // telefono: la riga attiva è la prima ancora visibile sotto il DVD (all'inizio la prima, in fondo l'ultima)
        const rows = root.current?.querySelectorAll<HTMLElement>('.pindex__row');
        if (!rows?.length) return;
        const line = edge() + 28;
        let k = rows.length - 1;
        for (let j = 0; j < rows.length; j++) if (rows[j].getBoundingClientRect().bottom > line) { k = j; break; }
        setSel(order[k].id);
      } else if (matchMedia(MQ.desktop).matches) {
        // desktop: il tratto della scena diviso in parti uguali, una per progetto
        setSel(order[projectAt(scrollY)].id);
      }
    };
    const on = () => { lastScroll.current = performance.now(); if (!raf) raf = requestAnimationFrame(sync); };
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    sync();
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  // passaggio del mouse (solo se il mouse si muove davvero, non se la lista scorre sotto di lui)
  const onRowMove = (id: string, e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || performance.now() - lastScroll.current < 180 || id === sel) return;
    setSel(id);
  };
  // focus da tastiera: la riga deve essere in vista (telefono: sotto il DVD; desktop: nella scena), il DVD la segue
  const onRowFocus = (id: string, e: React.FocusEvent<HTMLElement>) => {
    setSel(id);
    const r = e.currentTarget.getBoundingClientRect();
    if (stage.flow) {
      const top = edge() + 10;
      if (r.top < top || r.bottom > innerHeight - 8) window.scrollBy({ top: r.top - top, behavior: 'instant' as ScrollBehavior });
    } else if (matchMedia(MQ.desktop).matches && (r.top < 70 || r.bottom > innerHeight - 8)) {
      window.scrollTo({ top: projectY(order.findIndex((x) => x.id === id)), behavior: 'instant' as ScrollBehavior });
    }
  };

  // senza 3D: la copertina disegnata cambia con un mezzo giro
  useLayoutEffect(() => {
    if (prevSel.current === sel) return;
    const dir = order.findIndex((x) => x.id === sel) > order.findIndex((x) => x.id === prevSel.current) ? 1 : -1;
    prevSel.current = sel;
    if (prefersReduced()) return;
    if (caseRef.current) gsap.fromTo(caseRef.current, { rotationY: -60 * dir, x: 60 * dir, autoAlpha: 0.3 }, { rotationY: 0, x: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' });
  }, [sel]);

  // richieste dal router: aprire un caso o chiudere il pannello
  useEffect(() => onProjectRequest((id) => {
    if (id) {
      const a = document.activeElement as HTMLElement | null;
      opener.current = a && a !== document.body && !dlg.current?.contains(a) ? a : null;
      // (i progetti in evidenza sono in Darioflix, non sullo scaffale: la scelta dello scaffale resta com'è)
      if (order.some((x) => x.id === id)) setSel(id);
      setOpen(id);
    } else setOpen(null);
  }), []);

  /** posizione della pagina all'apertura: alla chiusura si torna esattamente lì */
  const openY = useRef(0);
  useEffect(() => {
    const d = dlg.current!;
    caseShown(open && hasCase(open) ? open : null);
    if (open) {
      if (!d.open) { openY.current = scrollY; d.showModal(); }
      d.scrollTop = 0;
      document.documentElement.classList.add('is-locked');
    } else if (d.open) {
      d.close();
    }
  }, [open]);

  const onClosed = () => {
    document.documentElement.classList.remove('is-locked');
    if (Math.abs(scrollY - openY.current) > 1) window.scrollTo({ top: openY.current, behavior: 'instant' as ScrollBehavior });
    // il focus torna a chi ha aperto il caso; altrimenti alla riga del progetto
    const visible = (el: HTMLElement | null | undefined) => !!el && el.getClientRects().length > 0;
    const row = root.current?.querySelector<HTMLElement>(`.pindex a[href="#${CSS.escape(sel)}"]`);
    const back = opener.current && document.contains(opener.current) && !opener.current.closest('[inert]') && visible(opener.current)
      ? opener.current : row;
    back?.focus({ preventScroll: true });
    setOpen(null);
  };
  const close = () => {
    // approfondimento aperto con un clic: si torna alla voce di prima (Indietro lo chiude senza spostare la pagina)
    if (open && history.state?.study === open && location.hash === `#${open}`) { history.back(); return; }
    if (location.hash === `#${open}`) history.replaceState(null, '', open && dfIds.has(open) ? '#darioflix' : '#progetti');
    setOpen(null);
  };

  const study = hasCase(open);
  const dp = open ? projectById(open) : null;

  return (
    <Scene id="progetti" label="Altri progetti" className="shelf" ref={root}>
      <SectionHead n="05" label="Altri progetti" title="Lo scaffale" sub="Prototipi, proposte e casi ITS · un DVD per progetto" />

      <div className="shelf__grid">
        {/* una riga per progetto: nome e competenza; un clic o Invio apre il caso (il DVD scelto resta nella stanza) */}
        <ol className="pindex" aria-label="Progetti di marketing" data-enter>
          {order.map((x) => (
            <li key={x.id}>
              <a className={`pindex__row${x.id === sel ? ' is-sel' : ''}`} href={`#${x.id}`} aria-current={x.id === sel ? 'true' : undefined}
                onPointerMove={(e) => onRowMove(x.id, e)} onPointerDown={() => setSel(x.id)} onFocus={(e) => onRowFocus(x.id, e)}>
                <span className="pindex__n" aria-hidden="true">{pad(projects.indexOf(x) + 1)}</span>
                <span className="pindex__t"><b>{x.title}</b><small>{x.skill}</small></span>
                <span className="pindex__go" aria-hidden="true">→</span>
              </a>
            </li>
          ))}
        </ol>
        {/* senza 3D: la copertina disegnata del progetto scelto, in vista dentro la sezione */}
        {!has3d && (
          <div className="pflat" aria-hidden="true">
            <div className="pflat__case" ref={caseRef}><FlatCover p={p} /></div>
          </div>
        )}
      </div>

      {createPortal(<dialog className={`cdlg${study ? ' cdlg--study' : ''}`} ref={dlg} data-theme={study ? open! : undefined}
        aria-labelledby={study ? `study-${open}` : dp ? `${dp.id}-h` : undefined}
        onClose={onClosed} onCancel={(e) => { e.preventDefault(); close(); }}
        onClick={(e) => { if (e.target === dlg.current) close(); }}>
        {study && (
          <div className="cdlg__in">
            <div className="cdlg__bar">
              <span className="label">Progetto didattico</span>
              <button type="button" className="btn btn--ghost cdlg__x" onClick={close}>Chiudi <span aria-hidden="true">✕</span></button>
            </div>
            <CaseStudy id={open!} onClose={close} />
          </div>
        )}
        {!study && dp && (
          <div className="cdlg__in">
            <div className="cdlg__bar">
              <span className="label acc">Caso {pad(projects.indexOf(dp) + 1)} / {pad(projects.length)}</span>
              <button type="button" className="btn btn--ghost cdlg__x" onClick={close}>Chiudi <span aria-hidden="true">✕</span></button>
            </div>
            <ProjectCase p={dp} n={projects.indexOf(dp) + 1} />
          </div>
        )}
      </dialog>, document.body)}
    </Scene>
  );
}
