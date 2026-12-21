import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { tools, cv, documents, person, profile } from '../../data/site';
import { spots, BOARD } from '../../desk/board';
import { Scene } from '../../scenes/Scene';
import { useHas3d, useFlat } from '../../lib/useHas3d';
import { SectionHead } from './SectionHead';

/**
 * Curriculum: esperienze (in breve, gli stessi dati di "Chi sono"), formazione, lingue e strumenti.
 * Con la scrivania 3D gli strumenti ("complici digitali") compaiono sullo schermo del monitor scorrendo;
 * l'elenco resta nella pagina per i lettori di schermo e per #strumenti.
 */
export function CvScene() {
  const has3d = useHas3d();
  return (
    <Scene id="cv" label="Curriculum" className="cvs">
      <SectionHead n="05" label="Strumenti e curriculum" title="Curriculum" />
      <div className="cvs__grid">
        <div className="cv" data-enter>
          <div><h3 className="label acc">Esperienze</h3><dl>{profile.path.filter((e) => e.type !== 'Formazione').map((e) => <div key={e.where}><dt>{e.when}</dt><dd>{e.where} · {e.what}</dd></div>)}</dl></div>
          <div><h3 className="label acc">Formazione</h3><dl>{cv.education.map((e) => <div key={e.what}><dt>{e.when}</dt><dd>{e.what}</dd></div>)}</dl></div>
          <div><h3 className="label acc">Lingue</h3><p>{cv.languages}</p></div>
          {(documents.cvPdf || documents.portfolioPdf) && (
            <p className="case__links">
              {documents.cvPdf && <a className="btn btn--fill" href={documents.cvPdf} download>Scarica il CV (PDF)</a>}
              {documents.portfolioPdf && <a className="btn" href={documents.portfolioPdf} download>Portfolio (PDF)</a>}
            </p>
          )}
        </div>
        {has3d && <p className="label cvs__hint" aria-hidden="true">Scorri: sul monitor i complici digitali, divisi per attività</p>}
        <div className={`tools${has3d ? ' tools--3d' : ''}`} id="strumenti" data-enter>
          <h3 className="label acc">I miei complici digitali</h3>
          {tools.map((g) => (
            <div key={g.group}><h4 className="label">{g.group}</h4><ul>{g.items.map((i) => <li key={i.name}>{i.name} <span>— {i.use}</span></li>)}</ul></div>
          ))}
        </div>
      </div>
    </Scene>
  );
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
 * Finale: la bacheca dell'indagine sul muro dietro la scrivania ("chi c'è dietro i progetti?"),
 * con i progetti collegati al responsabile dai fili rossi.
 * Testo, mail e profili restano link veri nella pagina; sulla bacheca le stesse voci sono cliccabili col mouse.
 */
export function Contact() {
  const has3d = useHas3d(), flat = useFlat();
  const { linkedin, linktree } = person.links;
  // telefono: la bacheca si ingrandisce (pulsante o tocco sulla bacheca) e si richiude
  const [zoom, setZoom] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const src = useBoardImage(zoom);
  useEffect(() => {
    const d = dlg.current!;
    if (zoom && !d.open) d.showModal();
    if (!zoom && d.open) d.close();
  }, [zoom]);
  const open = (e: React.MouseEvent<HTMLElement>) => { opener.current = e.currentTarget; setZoom(true); };
  const onBoard = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('a') || !matchMedia('(max-width: 820px)').matches) return;
    opener.current = document.querySelector<HTMLElement>('.contact__zoom');
    setZoom(true);
  };
  return (
    <Scene id="contatti" label="Contatti" className="contact">
      <SectionHead n="06" label="Contatti" title="Parliamone" />
      <a className="contact__mail" href={`mailto:${person.email}`} data-enter>{person.email}</a>
      <p className="contact__more" data-enter>
        {linkedin && <a className="btn contact__li" href={linkedin} target="_blank" rel="noopener">LinkedIn</a>}
        {linktree && <a className="btn" href={linktree} target="_blank" rel="noopener">Linktree</a>}
        {has3d && <button type="button" className="btn btn--ghost contact__zoom" onClick={open}>Ingrandisci la bacheca</button>}
        <a className="btn btn--ghost" href="#progetti">Rivedi i progetti</a>
        <a className="btn btn--ghost" href="#top">Torna all'apertura</a>
      </p>
      {flat && <FlatBoard />}
      <p className="label contact__foot">{person.name} · {person.year}</p>
      {has3d && <div className="boardhit" onClick={onBoard}><BoardSpots /></div>}
      {createPortal(
        <dialog className="zdlg zdlg--board" ref={dlg} aria-label="La bacheca dell'indagine" onClose={() => { setZoom(false); opener.current?.focus({ preventScroll: true }); }}
          onClick={(e) => { if (e.target === dlg.current) setZoom(false); }}>
          <div className="zdlg__bar">
            <span className="label acc">La bacheca</span>
            <button type="button" className="btn btn--ghost zdlg__x" onClick={() => setZoom(false)}>Chiudi <span aria-hidden="true">✕</span></button>
          </div>
          <div className="zdlg__body">
            <div className="zdlg__spots">
              {src ? <img className="zdlg__img zdlg__img--board" src={src} alt="Bacheca dell'indagine: chi c'è dietro i progetti, con i lavori collegati da fili rossi" width={BOARD.w} height={BOARD.h} />
                : <div className="bflat__ph" style={{ aspectRatio: `${BOARD.w}/${BOARD.h}` }} />}
              <BoardSpots />
            </div>
            <p className="label zdlg__hint">Per vederla più grande ruota il telefono o allarga con due dita.</p>
          </div>
        </dialog>, document.body)}
    </Scene>
  );
}
