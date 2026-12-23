import { forwardRef } from 'react';
import { person, EDITION } from '../data/site';

/**
 * Custodia DVD trasparente in CSS 3D. Ogni parte è un livello distinto, animato da heroTimeline:
 *  - .dvd            corpo (rotazione verso la camera)
 *  - .dvd__back      retro esterno       - .dvd__tray   vassoio interno con mozzo
 *  - .dvd__spine     dorso               - .dvd__edge   bordi in plastica
 *  - .dvd__front     anta frontale, ruota intorno alla cerniera (bordo sinistro)
 *  - .dvd__disc      disco nel vassoio
 * L'indice all'interno dell'anta è un menu vero: diventa cliccabile quando la custodia è aperta (.is-open).
 */
export const chapters = [
  { label: 'Chi sono', href: '#profilo' },
  { label: 'Progetti in evidenza', href: '#darioflix' },
  { label: 'Lavori grafici', href: '#quaderno' },
  { label: 'Video', href: '#video' },
  { label: 'Altri progetti', href: '#progetti' },
  { label: 'Curriculum', href: '#cv' },
  { label: 'Contatti', href: '#contatti' },
];

export const DvdCase = forwardRef<HTMLDivElement>(function DvdCase(_props, ref) {
  return (
    <div className="dvd" ref={ref}>
      {/* retro esterno */}
      <div className="dvd__face dvd__back" aria-hidden="true">
        <div className="dvd__backart">
          <p className="dvd__mono">Contenuti</p>
          <ol>{chapters.map((c, i) => <li key={c.label}><span>0{i + 1}</span>{c.label}</li>)}</ol>
          <div className="dvd__barcode" />
          <p className="dvd__mono dvd__tiny">{person.city}</p>
        </div>
      </div>

      {/* vassoio interno: visibile quando l'anta è aperta */}
      <div className="dvd__face dvd__tray" aria-hidden="true">
        <i className="dvd__clip dvd__clip--a" />
        <i className="dvd__clip dvd__clip--b" />
        <i className="dvd__recess" />
        <i className="dvd__hub" />
      </div>

      {/* bordi e dorso */}
      <div className="dvd__spine" aria-hidden="true"><span>{person.name} — Portfolio</span></div>
      <div className="dvd__edge dvd__edge--r" aria-hidden="true" />
      <div className="dvd__edge dvd__edge--t" aria-hidden="true" />
      <div className="dvd__edge dvd__edge--b" aria-hidden="true" />

      {/* disco: porta il portfolio, non un singolo progetto */}
      <div className="dvd__discmount" aria-hidden="true">
        <div className="dvd__disc">
          <div className="dvd__discart">
            <span className="dvd__disclabel">{person.first} {person.last}</span>
            <span className="dvd__discsub">Portfolio</span>
          </div>
        </div>
      </div>

      {/* anta frontale con cerniera */}
      <div className="dvd__hinge">
        <div className="dvd__front">
          <div className="dvd__face dvd__front-out" aria-hidden="true">
            <div className="dvd__insert">
              <img src={person.coverArt.src} alt="" width={person.coverArt.w} height={person.coverArt.h} decoding="async" />
              {/* l'edizione compare solo qui (indicazione editoriale, non una data dei lavori) */}
              <div className="dvd__meta"><i />FRAME_01<span>{EDITION}</span></div>
              <div className="dvd__title">
                <b>{person.first}<br />{person.last}</b>
                <i />
                <span>{person.role}</span>
              </div>
            </div>
            <div className="dvd__plastic"><i className="dvd__sheen" /></div>
          </div>
          <div className="dvd__face dvd__front-in">
            <nav className="dvd__liner" aria-label="Indice del DVD">
              <p className="dvd__mono" aria-hidden="true">Indice</p>
              <ol>
                {chapters.map((c, i) => (
                  <li key={c.label}><a href={c.href} tabIndex={-1} data-liner><span>0{i + 1}</span>{c.label}</a></li>
                ))}
              </ol>
              <p className="dvd__mono dvd__tiny" aria-hidden="true">Scegli un capitolo o scorri</p>
            </nav>
            <div className="dvd__plastic dvd__plastic--in" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
});
