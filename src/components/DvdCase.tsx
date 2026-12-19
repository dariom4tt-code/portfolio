import { forwardRef } from 'react';
import { person, projects } from '../data/site';

const first = projects[0]; // il disco porta il primo progetto

/**
 * Custodia DVD trasparente in CSS 3D. Ogni parte è un livello distinto, animato da heroTimeline:
 *  - .dvd            corpo (rotazione verso la camera)
 *  - .dvd__back      retro esterno       - .dvd__tray   vassoio interno con mozzo
 *  - .dvd__spine     dorso               - .dvd__edge   bordi in plastica
 *  - .dvd__front     anta frontale, ruota intorno alla cerniera (bordo sinistro)
 *  - .dvd__disc      disco, esce dal vassoio
 * Puramente decorativa: i testi leggibili sono anche nell'HTML della prima schermata.
 */
const chapters = ['Chi sono', 'Quaderno', 'VHS', 'Progetti', 'Curriculum'];

export const DvdCase = forwardRef<HTMLDivElement>(function DvdCase(_props, ref) {
  return (
    <div className="dvd" ref={ref} aria-hidden="true">
      {/* retro esterno */}
      <div className="dvd__face dvd__back">
        <div className="dvd__backart">
          <p className="dvd__mono">Contenuti</p>
          <ol>{chapters.map((c, i) => <li key={c}><span>0{i + 1}</span>{c}</li>)}</ol>
          <div className="dvd__barcode" />
          <p className="dvd__mono dvd__tiny">{person.city} · {person.year}</p>
        </div>
      </div>

      {/* vassoio interno: visibile quando l'anta è aperta */}
      <div className="dvd__face dvd__tray">
        <i className="dvd__clip dvd__clip--a" />
        <i className="dvd__clip dvd__clip--b" />
        <i className="dvd__recess" />
        <i className="dvd__hub" />
      </div>

      {/* bordi e dorso */}
      <div className="dvd__spine"><span>{person.name} — Portfolio {person.year}</span></div>
      <div className="dvd__edge dvd__edge--r" />
      <div className="dvd__edge dvd__edge--t" />
      <div className="dvd__edge dvd__edge--b" />

      {/* disco */}
      <div className="dvd__discmount">
        <div className="dvd__disc">
          <div className="dvd__discart">
            <span className="dvd__disclabel">{first.title}</span>
            <span className="dvd__discsub">01 · {first.kind}</span>
          </div>
        </div>
      </div>

      {/* anta frontale con cerniera */}
      <div className="dvd__hinge">
        <div className="dvd__front">
          <div className="dvd__face dvd__front-out">
            <div className="dvd__insert">
              <img src={person.coverArt.src} alt="" width={person.coverArt.w} height={person.coverArt.h} decoding="async" />
              <div className="dvd__meta"><i />FRAME_01<span>{person.year}</span></div>
              <div className="dvd__title">
                <b>{person.first}<br />{person.last}</b>
                <i />
                <span>{person.role}</span>
              </div>
            </div>
            <div className="dvd__plastic"><i className="dvd__sheen" /></div>
          </div>
          <div className="dvd__face dvd__front-in">
            <div className="dvd__liner">
              <p className="dvd__mono">Indice</p>
              <ol>{chapters.map((c, i) => <li key={c}><span>0{i + 1}</span>{c}</li>)}</ol>
              <p className="dvd__mono dvd__tiny">Scorri per estrarre il disco</p>
            </div>
            <div className="dvd__plastic dvd__plastic--in" />
          </div>
        </div>
      </div>
    </div>
  );
});
