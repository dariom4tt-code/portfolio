import { profile, person } from '../../data/site';
import { Scene } from '../../scenes/Scene';
import { SectionHead } from './SectionHead';

/** Identikit: il foglio personale trovato nel fascicolo, in prima persona. Nessun lavoro o cliente citato. */
export function Profile() {
  return (
    <Scene id="profilo" label="Chi sono" className="prof">
      <div className="prof__grid">
        <div className="prof__main">
          <SectionHead n="01" label={profile.label} title={profile.title} />
          <div className="prof__text" data-enter>
            {profile.paragraphs.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
            <p className="prof__sign" aria-hidden="true">{profile.signature}</p>
          </div>
        </div>
        <figure className="prof__photo" data-enter>
          <img src={person.portrait.src} alt={person.portrait.alt} width={person.portrait.w} height={person.portrait.h} loading="lazy" decoding="async" />
        </figure>
      </div>
    </Scene>
  );
}
