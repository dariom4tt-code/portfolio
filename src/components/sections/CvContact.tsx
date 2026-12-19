import { tools, cv, documents, person } from '../../data/site';
import { Scene } from '../../scenes/Scene';
import { SectionHead } from './SectionHead';

/** Strumenti e curriculum nella stessa scena; #strumenti resta un punto di arrivo. */
export function CvScene() {
  return (
    <Scene id="cv" label="Curriculum" className="cvs">
      <SectionHead n="05" label="Strumenti e curriculum" title="Curriculum" />
      <div className="cvs__grid">
        <div className="cv" data-enter>
          <div><h3 className="label acc">Esperienza</h3><dl>{cv.experience.map((e) => <div key={e.what}><dt>{e.when}</dt><dd>{e.what}</dd></div>)}</dl></div>
          <div><h3 className="label acc">Formazione</h3><dl>{cv.education.map((e) => <div key={e.what}><dt>{e.when}</dt><dd>{e.what}</dd></div>)}</dl></div>
          <div><h3 className="label acc">Lingue</h3><p>{cv.languages}</p></div>
          {(documents.cvPdf || documents.portfolioPdf) && (
            <p className="case__links">
              {documents.cvPdf && <a className="btn btn--fill" href={documents.cvPdf} download>Scarica il CV (PDF)</a>}
              {documents.portfolioPdf && <a className="btn" href={documents.portfolioPdf} download>Portfolio (PDF)</a>}
            </p>
          )}
        </div>
        <div className="tools" id="strumenti" data-enter>
          <h3 className="label acc">Strumenti, per attività</h3>
          {tools.map((g) => (
            <div key={g.group}><h4 className="label">{g.group}</h4><ul>{g.items.map((i) => <li key={i}>{i}</li>)}</ul></div>
          ))}
        </div>
      </div>
    </Scene>
  );
}

export function Contact() {
  return (
    <Scene id="contatti" label="Contatti" className="contact">
      <SectionHead n="06" label="Contatti" title="Parliamone" sub={`${person.city} · agenzie e PMI`} />
      <a className="contact__mail" href={`mailto:${person.email}`} data-enter>{person.email}</a>
      <p className="contact__more" data-enter>
        <a className="btn btn--ghost" href="#progetti">Rivedi i progetti</a>
        <a className="btn btn--ghost" href="#top">Torna all'apertura</a>
      </p>
      <p className="label contact__foot">{person.name} · {person.year}</p>
    </Scene>
  );
}
