import { profile, person } from '../../data/site';
import { Scene } from '../../scenes/Scene';
import { SectionHead } from './SectionHead';

export function Profile() {
  return (
    <Scene id="profilo" label="Chi sono" className="prof">
      <div className="prof__grid">
        <div className="prof__main">
          <SectionHead n="01" label={profile.label} title={profile.title} />
          <div className="prof__text" data-enter>
            <p className="prof__lead">{profile.lead.text}{' '}
              <a className="prof__ex" href="#quaderno" data-nbwork={profile.lead.work}>{profile.lead.cta} <span aria-hidden="true">→</span></a>
            </p>
            {profile.paragraphs.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
          </div>
        </div>
        <figure className="prof__photo" data-enter>
          <img src={person.portrait.src} alt={person.portrait.alt} width={person.portrait.w} height={person.portrait.h} loading="lazy" decoding="async" />
        </figure>
      </div>
      <ol className="path">
        {profile.path.map((s) => (
          <li key={s.where} data-enter>
            <p className="label">{s.when} · <span className="acc">{s.type}</span></p>
            <h3>{s.where}</h3>
            <p className="path__what">{s.what}</p>
            {s.desc && <p className="path__desc">{s.desc}</p>}
            {s.items.length > 0 && <ul>{s.items.map((i) => <li key={i}>{i}</li>)}</ul>}
          </li>
        ))}
      </ol>
    </Scene>
  );
}
