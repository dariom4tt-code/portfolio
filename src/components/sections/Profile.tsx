import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { profile, dossier } from '../../data/site';
import { Scene } from '../../scenes/Scene';
import { useHas3d, useFlat } from '../../lib/useHas3d';
import { useOverlay } from '../../lib/useOverlay';
import { useMedia } from '../../lib/useMedia';
import { Rich } from '../../lib/rich';
import { SectionHead } from './SectionHead';
import { ZoomPane } from '../ZoomPane';

/**
 * Chi sono (scena 01). La stanza è dell'investigatore: sulla scrivania il fascicolo aperto (ritratto, foto al bar,
 * dossier dattiloscritto). Il testo è di Dario, in prima persona: sale sopra l'inquadratura con un fondo scuro
 * e si chiude con «Osservo, analizzo, progetto.». La voce dell'investigatore resta nei documenti del fascicolo.
 * Il fascicolo si ingrandisce (clic, tocco, tastiera): nella vista estesa le due pagine si leggono anche in verticale.
 */
export function Profile() {
  const has3d = useHas3d(), flat = useFlat();
  const [zoom, setZoom] = useState(false);
  const dlg = useOverlay(zoom, setZoom);
  const open = () => setZoom(true);
  const win = has3d ? (
    <button type="button" className="board__open winhit" onClick={open} aria-label="Ingrandisci il fascicolo">
      <span className="board__icon" aria-hidden="true">⤢</span>
    </button>
  ) : null;
  return (
    <Scene id="profilo" label="Chi sono" className="prof" win={win}>
      <div className="prof__grid">
        <div className="prof__main">
          <SectionHead n="01" label={profile.label} title={profile.title} />
          <div className="prof__text" data-enter>
            {profile.paragraphs.map((p) => <p key={p.slice(0, 24)}><Rich text={p} /></p>)}
          </div>
          <p className="prof__motto" data-enter>{profile.motto}</p>
        </div>
        {flat && <FlatDossier onOpen={open} />}
      </div>
      <DossierText />
      {/* desktop: zona cliccabile sul fascicolo (fuori dal testo che scorre; la posiziona la scrivania) */}
      {has3d && createPortal(
        <div className="dossierhit">
          <button type="button" className="boardhit__open" onClick={open} aria-label="Ingrandisci il fascicolo">
            <span className="boardhit__hint" aria-hidden="true">⤢ Ingrandisci</span>
          </button>
        </div>, document.body)}
      {createPortal(
        <dialog className="zdlg zdlg--board zdlg--dossier" ref={dlg} aria-label={`Fascicolo · caso n. ${dossier.caseNo}`}>
          <div className="zdlg__bar">
            <span className="label acc">Fascicolo · caso n. {dossier.caseNo}</span>
            <button type="button" className="btn btn--ghost zdlg__x" onClick={() => setZoom(false)}>Chiudi <span aria-hidden="true">✕</span></button>
          </div>
          {zoom && <DossierView />}
        </dialog>, document.body)}
    </Scene>
  );
}

/** il testo del fascicolo, per i lettori di schermo (nella scena è disegnato sulla texture) */
function DossierText() {
  return (
    <section className="sr" aria-label={`Fascicolo sulla scrivania, caso n. ${dossier.caseNo}`}>
      <p>{dossier.left.caseLabel}. {dossier.left.stamp}. {dossier.left.note}. Ritratto e foto al bar.</p>
      <h3>{dossier.title}</h3>
      <dl>{dossier.fields.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <h4>{dossier.marks.title}</h4><p>{dossier.marks.text}</p>
      <h4>{dossier.skills.title}</h4><ul>{dossier.skills.items.map((s) => <li key={s}>{s}</li>)}</ul>
      <h4>{dossier.notes.title}</h4><p>{dossier.notes.text}</p>
      <h4>{dossier.quote.title}</h4><p>{dossier.quote.text}</p>
    </section>
  );
}

/** pagine del fascicolo disegnate una volta come immagini (scala: dettaglio della vista estesa) */
function usePages(on: boolean, s: number) {
  const [pages, setPages] = useState<{ left: string; right: string; spread: string } | null>(null);
  useEffect(() => {
    if (!on || pages) return;
    let off = false;
    void import('../../desk/textures').then(async (m) => {
      const { left, right } = await m.dossierPages(s);
      const spread = await m.folderTexture();
      if (!off) setPages({ left: left.toDataURL('image/webp', 0.88), right: right.toDataURL('image/webp', 0.9), spread: spread.toDataURL('image/webp', 0.86) });
    });
    return () => { off = true; };
  }, [on, pages, s]);
  return pages;
}

/** vista estesa: in orizzontale le due pagine affiancate, in verticale una sotto l'altra (si scorre e si ingrandisce) */
function DossierView() {
  const pages = usePages(true, 2.4);
  const tall = useMedia('(max-aspect-ratio: 1/1)');
  const ratio = tall ? (2 * 820) / 600 : 820 / 1200;
  return (
    <ZoomPane ratio={ratio} fit={tall ? 'width' : 'contain'} label="Fascicolo">
      <div className={`dzv${tall ? ' dzv--tall' : ''}`}>
        {pages ? (
          <>
            <img src={pages.left} alt={`Pagina sinistra: ritratto di Dario con graffetta, foto al bar in bianco e nero, «${dossier.left.note}», caso n. ${dossier.caseNo}, timbro ${dossier.left.stamp}`} draggable={false} />
            <img src={pages.right} alt={`Pagina destra: ${dossier.title} (il testo completo è riportato nella pagina)`} draggable={false} />
          </>
        ) : <div className="bflat__ph" style={{ aspectRatio: `${1 / ratio}` }} />}
      </div>
    </ZoomPane>
  );
}

/** versione senza 3D: il fascicolo aperto come immagine, che si ingrandisce */
function FlatDossier({ onOpen }: { onOpen: () => void }) {
  const pages = usePages(true, 1);
  return (
    <button type="button" className="prof__dossier" onClick={onOpen} aria-label="Ingrandisci il fascicolo" data-enter>
      {pages ? <img src={pages.spread} alt="" width={1200} height={820} /> : <span className="bflat__ph" />}
      <span className="boardhit__hint" aria-hidden="true">⤢ Ingrandisci</span>
    </button>
  );
}
