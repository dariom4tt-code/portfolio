import { profile, person } from '../../data/site';
import { SectionHead } from './SectionHead';

export function Profile() {
  return (
    <section className="sec" id="profilo" aria-labelledby="profilo-h">
      <div className="profile">
        <div>
          <div id="profilo-h"><SectionHead n="01" label="Chi sono" title={<>{profile.title[0]} <em>{profile.title[1]}</em></>} /></div>
          <div className="profile__text">{profile.paragraphs.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}</div>
        </div>
        <figure className="profile__photo">
          <img src={person.portrait.src} alt={person.portrait.alt} width={person.portrait.w} height={person.portrait.h} loading="lazy" decoding="async" />
        </figure>
      </div>
      <ol className="path">
        {profile.path.map((s) => (
          <li key={s.where}>
            <p className="label">{s.when}</p>
            <h3>{s.where}</h3>
            <p className="path__what">{s.what}</p>
            <p className="label path__type">{s.type}</p>
            <ul>{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </li>
        ))}
      </ol>
      <p className="note">{profile.note}</p>
    </section>
  );
}
