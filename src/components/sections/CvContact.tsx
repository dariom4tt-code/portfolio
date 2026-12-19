import { tools, cv, documents, person } from '../../data/site';
import { SectionHead } from './SectionHead';

export function Tools() {
  return (
    <section className="sec" id="strumenti" aria-labelledby="strumenti-h">
      <div id="strumenti-h"><SectionHead n="05" label="Strumenti" title="Con cosa lavoro" /></div>
      <div className="tools">
        {tools.map((g) => (
          <div key={g.group}><h3 className="label acc">{g.group}</h3><ul>{g.items.map((i) => <li key={i}>{i}</li>)}</ul></div>
        ))}
      </div>
    </section>
  );
}

export function Cv() {
  return (
    <section className="sec" id="cv" aria-labelledby="cv-h">
      <div id="cv-h"><SectionHead n="06" label="Curriculum" title="Curriculum" /></div>
      <div className="cv">
        <div><h3 className="label acc">Esperienza</h3><dl>{cv.experience.map((e) => <div key={e.what}><dt>{e.when}</dt><dd>{e.what}</dd></div>)}</dl></div>
        <div><h3 className="label acc">Formazione</h3><dl>{cv.education.map((e) => <div key={e.what}><dt>{e.when}</dt><dd>{e.what}</dd></div>)}</dl></div>
        <div><h3 className="label acc">Lingue</h3><p>{cv.languages}</p></div>
      </div>
      {(documents.cvPdf || documents.portfolioPdf) && (
        <p className="case__links">
          {documents.cvPdf && <a className="btn btn--fill" href={documents.cvPdf} download>Scarica il CV (PDF)</a>}
          {documents.portfolioPdf && <a className="btn" href={documents.portfolioPdf} download>Portfolio (PDF)</a>}
        </p>
      )}
    </section>
  );
}

export function Contact() {
  return (
    <section className="sec contact" id="contatti" aria-labelledby="contatti-h">
      <div id="contatti-h"><SectionHead n="07" label="Contatti" title="Parliamone" sub={`${person.city} · agenzie e PMI`} /></div>
      <a className="contact__mail" href={`mailto:${person.email}`}>{person.email}</a>
    </section>
  );
}
