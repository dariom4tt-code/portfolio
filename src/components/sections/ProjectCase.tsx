import type { Project } from '../../data/site';
import { statusLabel } from '../../data/site';

const teamLabel = (p: Project) => p.teamNote ?? null;

export function ProjectCase({ p, n }: { p: Project; n: number }) {
  return (
    <article className={`case${p.featured ? ' case--feat' : ''}`} id={p.id} aria-labelledby={`${p.id}-h`}>
      <header className="case__head">
        <p className="label"><span className="acc">{String(n).padStart(2, '0')}</span> / {p.kind} · {p.year}</p>
        <h3 id={`${p.id}-h`}>{p.title}</h3>
        <ul className="tags" aria-label="Tipo di lavoro">
          <li>{p.context}</li>
          {teamLabel(p) && <li>{teamLabel(p)}</li>}
          <li className="tags__status">{statusLabel[p.status]}</li>
        </ul>
      </header>
      <div className="case__lead">
        <p><b className="label">L'idea</b> {p.idea}</p>
        {p.contribution && <p><b className="label acc">Il mio contributo</b> {p.contribution}</p>}
      </div>
      {p.shots.length > 0 && (
        <div className="case__shots">
          {p.shots.map((s) => (
            <figure key={s.src}>
              <img src={s.src} alt={s.alt} width={s.w} height={s.h} loading="lazy" decoding="async" />
              <figcaption>{s.alt}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="case__cells">
        <div><h4 className="label">Lavoro realizzato nel progetto</h4><p>{p.delivered}</p></div>
        <div><h4 className="label">Obiettivo dichiarato · proposta</h4><p>{p.goal}</p></div>
      </div>
      {(p.links.length > 0 || p.materials.length > 0) && (
        <p className="case__links">
          {p.links.map((l) => <a key={l.url} className="btn btn--fill" href={l.url} target="_blank" rel="noopener">{l.label} <span aria-hidden="true">↗</span></a>)}
          {p.materials.map((l) => <a key={l.url} className="btn btn--ghost" href={l.url} target="_blank" rel="noopener">{l.label} <span aria-hidden="true">↗</span></a>)}
        </p>
      )}
      {p.note && <p className="note">{p.note}</p>}
    </article>
  );
}
