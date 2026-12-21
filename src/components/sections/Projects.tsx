import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { projects, statusLabel, deliveredLabel, type Project } from '../../data/site';
import { gsap, useGSAP, MQ, prefersReduced } from '../../lib/gsap';
import { Scene } from '../../scenes/Scene';
import { seg, stage, SCENES, GAP } from '../../scenes/layout';
import { navigate, onProjectRequest } from '../../scenes/nav';
import { SectionHead } from './SectionHead';
import { ProjectCase } from './ProjectCase';
import { projectCover } from '../../desk/textures';
import { useHas3d } from '../../lib/useHas3d';

const pad = (n: number) => String(n).padStart(2, '0');
const featured = projects.filter((p) => p.featured);
const others = projects.filter((p) => !p.featured);
const order = [...featured, ...others];

/** frase sul contributo: personale solo se confermata, altrimenti il lavoro del gruppo o del progetto */
function contributionLine(p: Project): { label: string; text: string } {
  if (p.contribution) return { label: 'Il mio contributo', text: p.contribution };
  return { label: p.teamNote ? `${deliveredLabel(p)} · ${p.teamNote}` : deliveredLabel(p), text: p.delivered };
}

/** copertina disegnata (stessa della custodia 3D), mostrata quando la scrivania 3D non c'è */
function FlatCover({ p }: { p: Project }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    void projectCover(p).then((c) => { if (on) setSrc(c.toDataURL('image/webp', 0.86)); });
    return () => { on = false; };
  }, [p]);
  return src ? <img src={src} alt="" width={540} height={760} /> : <div className="pflat__ph" />;
}

/**
 * Scaffale DVD. I dorsi sono schede (frecce, Home, Fine). Selezionando un dorso la custodia corrispondente
 * arriva in primo piano e copertina, testo e pulsanti cambiano insieme. "Apri il caso" apre il pannello
 * dettagli: Escape, ritorno del focus, link diretto (#viva…), Indietro/Avanti e chiusura quando si cambia scena.
 */
export function Projects() {
  const [sel, setSel] = useState(order[0].id);
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const caseRef = useRef<HTMLDivElement>(null);
  const has3d = useHas3d();
  const info = useRef<HTMLDivElement>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const prevSel = useRef(sel);

  const p = projects.find((x) => x.id === sel)!;
  const n = projects.indexOf(p) + 1;
  const c = contributionLine(p);
  const link = p.links[0];

  // entrata dei dorsi all'inizio della scena
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
      gsap.fromTo('.spine__in', { yPercent: 70, autoAlpha: 0 }, {
        yPercent: 0, autoAlpha: 1, stagger: 0.05, ease: 'power2.out',
        scrollTrigger: { start: () => seg('progetti').start - 40, end: () => seg('progetti').start + (seg('progetti').end - seg('progetti').start) * 0.45, scrub: 0.5, invalidateOnRefresh: true },
      });
    });
  }, { scope: root });

  // la custodia 3D scelta esce dalla pila e si gira verso la camera
  useEffect(() => { dispatchEvent(new CustomEvent('desk:dvd', { detail: sel })); }, [sel]);

  /*
   * Telefono: la custodia attiva sta nella fascia in alto, le righe scorrono sotto (ritagliate al bordo della fascia).
   * La riga attiva è la prima ancora visibile sotto il DVD (linea di lettura): all'inizio la prima, in fondo l'ultima.
   * Con un caso aperto lo scroll non cambia la scelta.
   */
  const openRef = useRef(open);
  openRef.current = open;
  const edge = () => (stage.band[SCENES.findIndex((x) => x.id === 'progetti')] ?? 0) + GAP;
  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      if (!stage.flow || openRef.current) return;
      const s = seg('progetti');
      if (!s || scrollY < s.start - innerHeight || scrollY > s.end + innerHeight) return;
      const rows = root.current?.querySelectorAll<HTMLElement>('.pindex__row');
      if (!rows?.length) return;
      const line = edge() + 28;
      let k = rows.length - 1;
      for (let j = 0; j < rows.length; j++) if (rows[j].getBoundingClientRect().bottom > line) { k = j; break; }
      setSel(order[k].id);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(sync); };
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    sync();
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  // focus da tastiera su una riga: la riga va sulla linea di lettura, sotto il DVD (mai nascosta dal ritaglio)
  const onRowFocus = (id: string, e: React.FocusEvent<HTMLElement>) => {
    setSel(id);
    if (!stage.flow) return;
    const r = e.currentTarget.getBoundingClientRect(), top = edge() + 10;
    if (r.top < top || r.bottom > innerHeight - 8) window.scrollBy({ top: r.top - top, behavior: 'instant' as ScrollBehavior });
  };

  // testo e copertina cambiano insieme
  useLayoutEffect(() => {
    if (prevSel.current === sel) return;
    const dir = order.findIndex((x) => x.id === sel) > order.findIndex((x) => x.id === prevSel.current) ? 1 : -1;
    prevSel.current = sel;
    if (prefersReduced()) return;
    if (caseRef.current) gsap.fromTo(caseRef.current, { rotationY: -60 * dir, x: 60 * dir, autoAlpha: 0.3 }, { rotationY: 0, x: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' });
    gsap.fromTo(info.current!.children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out', clearProps: 'transform' });
  }, [sel]);

  // richieste dal router: aprire un caso o chiudere il pannello
  useEffect(() => onProjectRequest((id) => {
    if (id) {
      const a = document.activeElement as HTMLElement | null;
      opener.current = a && a !== document.body && !dlg.current?.contains(a) ? a : null;
      setSel(id);
      setOpen(id);
    } else setOpen(null);
  }), []);

  useEffect(() => {
    const d = dlg.current!;
    if (open) {
      if (!d.open) d.showModal();
      d.scrollTop = 0;
      document.documentElement.classList.add('is-locked');
    } else if (d.open) {
      d.close();
    }
  }, [open]);

  const onClosed = () => {
    document.documentElement.classList.remove('is-locked');
    // il focus torna a chi ha aperto il caso; altrimenti al comando visibile del progetto (riga dell'indice o "Apri il caso")
    const visible = (el: HTMLElement | null | undefined) => !!el && el.getClientRects().length > 0;
    const row = root.current?.querySelector<HTMLElement>(`.pindex a[href="#${CSS.escape(sel)}"]`);
    const back = opener.current && document.contains(opener.current) && !opener.current.closest('[inert]') && visible(opener.current)
      ? opener.current : visible(row) ? row : root.current?.querySelector<HTMLElement>('.pinfo__open');
    back?.focus({ preventScroll: true });
    setOpen(null);
  };
  const close = () => {
    if (location.hash === `#${open}`) history.replaceState(null, '', '#progetti');
    setOpen(null);
  };

  // telefono: il dorso scelto resta visibile nella fila (scorrimento orizzontale della sola fila, non della pagina)
  const spines = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = spines.current, b = row?.querySelector<HTMLElement>('[aria-selected=true]');
    if (!row || !b || row.scrollWidth <= row.clientWidth) return;
    const l = b.offsetLeft - row.offsetLeft, r = l + b.offsetWidth;
    if (l < row.scrollLeft + 8 || r > row.scrollLeft + row.clientWidth - 8) row.scrollTo({ left: l - (row.clientWidth - b.offsetWidth) / 2, behavior: prefersReduced() ? 'auto' : 'smooth' });
  }, [sel]);
  const si = order.findIndex((x) => x.id === sel);
  const step = (d: number) => setSel(order[(si + d + order.length) % order.length].id);

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const k = e.key;
    const j = k === 'ArrowRight' || k === 'ArrowDown' ? i + 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? order.length - 1 : null;
    if (j === null) return;
    e.preventDefault();
    const t = order[(j + order.length) % order.length];
    setSel(t.id);
    document.getElementById(t.id)?.focus();
  };

  const openCase = (id: string) => navigate(`#${id}`, { push: true });
  const dp = open ? projects.find((x) => x.id === open) : null;

  return (
    <Scene id="progetti" label="Progetti" className="shelf" ref={root}>
      <SectionHead n="04" label="Progetti" title="Lo scaffale" sub="Prototipi, proposte e casi ITS · un DVD per progetto" />

      {/* telefono: indice verticale, una riga per progetto; un tocco apre il caso (il DVD scelto resta nella stanza) */}
      <ol className="pindex" aria-label="Progetti di marketing" data-enter>
        {order.map((x) => (
          <li key={x.id}>
            <a className={`pindex__row${x.id === sel ? ' is-sel' : ''}`} href={`#${x.id}`} aria-current={x.id === sel ? 'true' : undefined}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSel(x.id); }} onPointerDown={() => setSel(x.id)} onFocus={(e) => onRowFocus(x.id, e)}>
              <span className="pindex__n" aria-hidden="true">{pad(projects.indexOf(x) + 1)}</span>
              <span className="pindex__t"><b>{x.title}</b><small>{x.skill}</small></span>
              <span className="pindex__go" aria-hidden="true">→</span>
            </a>
          </li>
        ))}
      </ol>

      <div className="shelf__top">
        <div className="pinfo" ref={info} role="tabpanel" id="shelf-panel" aria-labelledby={sel} data-enter>
          <p className="label"><span className="acc">{pad(n)}</span> / {p.kind} · {p.year}</p>
          <h3>{p.title}</h3>
          <p className="pinfo__skill">{p.skill}</p>
          <ul className="tags" aria-label="Tipo di lavoro">
            <li>{p.context}</li>
            {p.teamNote && <li>{p.teamNote}</li>}
            <li className="tags__status">{statusLabel[p.status]}</li>
          </ul>
          <p className="pinfo__line"><b className="label">L'idea</b> {p.idea}</p>
          <p className="pinfo__line"><b className={`label${p.contribution ? ' acc' : ''}`}>{c.label}</b> {c.text}</p>
          <p className="pinfo__cta">
            <button type="button" className="btn btn--fill pinfo__open" onClick={() => openCase(p.id)}>Apri il caso</button>
            {link && <a className="btn pinfo__try" href={link.url} target="_blank" rel="noopener">{link.label} <span aria-hidden="true">↗</span></a>}
          </p>
        </div>
        {!has3d && (
          <div className="pflat" data-enter aria-hidden="true">
            <div className="pflat__case" ref={caseRef}><FlatCover p={p} /></div>
          </div>
        )}
      </div>

      <div className="shelf__row" data-enter>
        <div className="shelf__spines" role="tablist" aria-label="Scaffale dei progetti" ref={spines}>
          {order.map((x, i) => (
            <button key={x.id} id={x.id} role="tab" type="button" aria-selected={x.id === sel} aria-controls="shelf-panel"
              tabIndex={x.id === sel ? 0 : -1} className={`spine${x.featured ? ' spine--feat' : ''}${i === featured.length ? ' spine--gap' : ''}`}
              onClick={() => setSel(x.id)} onKeyDown={(e) => onTabKey(e, i)}>
              <span className="spine__in">
                <small>{pad(projects.indexOf(x) + 1)}</small>
                <b>{x.title}</b>
                {x.featured && <i aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>
        <div className="shelf__nav">
          <button type="button" onClick={() => step(-1)} aria-label={`DVD precedente: ${order[(si - 1 + order.length) % order.length].title}`}><span aria-hidden="true">←</span></button>
          <p className="label" aria-live="polite"><span className="acc">DVD {pad(si + 1)} / {pad(order.length)}</span><b>{p.title}</b></p>
          <button type="button" onClick={() => step(1)} aria-label={`DVD successivo: ${order[(si + 1) % order.length].title}`}><span aria-hidden="true">→</span></button>
        </div>
        <p className="shelf__legend label" aria-hidden="true"><i /> In evidenza · gli altri progetti restano sullo scaffale</p>
      </div>

      {createPortal(<dialog className="cdlg" ref={dlg} aria-labelledby={dp ? `${dp.id}-h` : undefined}
        onClose={onClosed} onCancel={(e) => { e.preventDefault(); close(); }}
        onClick={(e) => { if (e.target === dlg.current) close(); }}>
        {dp && (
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
