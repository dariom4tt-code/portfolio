import { notebook } from '../../data/site';
import { SectionHead } from './SectionHead';

/* Versione base leggibile: la scena del quaderno animato arriva dopo la revisione. */
export function Notebook() {
  return (
    <section className="sec" id="quaderno" aria-label="Quaderno dei lavori grafici">
      <SectionHead n="02" label="Quaderno" title="Lavori per clienti" sub="Identità visive e social" />
      <div className="nb">
        {notebook.map((p, i) => (
          <article className="nb__page" key={p.id} id={p.id}>
            <div className="nb__imgs" data-count={p.shots.length}>
              {p.shots.map((s) => <img key={s.src} src={s.src} alt={s.alt} width={s.w} height={s.h} loading="lazy" decoding="async" />)}
            </div>
            <div className="nb__text">
              <p className="label"><span className="acc">0{i + 1}</span> · {p.client}</p>
              <h3>{p.title}</h3>
              <p>{p.idea}</p>
              <p className="mine"><b className="label acc">Il mio lavoro</b> {p.contribution}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
