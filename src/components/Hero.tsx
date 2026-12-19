import { useRef } from 'react';
import { useGSAP } from '../lib/gsap';
import { createHeroTimeline } from '../animations/heroTimeline';
import { DvdCase } from './DvdCase';
import { person, projects, documents } from '../data/site';
import { Scene } from '../scenes/Scene';

const first = projects[0]; // VIVA Frame: primo progetto della sequenza

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const rig = useRef<HTMLDivElement>(null);
  const dvd = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const next = useRef<HTMLDivElement>(null);
  const nextCard = useRef<HTMLDivElement>(null);
  const nextImg = useRef<HTMLImageElement>(null);
  const api = useRef<{ playToDisc: () => void } | null>(null);

  useGSAP(() => {
    api.current = createHeroTimeline({
      section: section.current!, pin: pin.current!, copy: copy.current!, rig: rig.current!, dvd: dvd.current!,
      bar: bar.current!, progress: progress.current!, next: next.current!, nextCard: nextCard.current!, nextImg: nextImg.current!,
    });
  }, { scope: section });

  const cvHref = documents.cvPdf ?? '#cv';
  const viva = first.links[0];

  return (
    <Scene id="top" label="Apertura" className="hero" ref={section} flush>
      <div className="hero__pin" ref={pin}>
        <div className="hero__dots" aria-hidden="true" />

        <div className="hero__copy" ref={copy}>
          <p className="label"><span className="acc">■</span> {person.city} · Portfolio {person.year}</p>
          <h1 id="hero-title" className="hero__name" tabIndex={-1} data-scene-title>
            <span>{person.first}</span> <span>{person.last}</span>
          </h1>
          <p className="hero__role">{person.role}</p>
          <p className="hero__line">{person.amazonLine}</p>
          <div className="hero__cta">
            <a className="btn btn--fill" href="#progetti">Vedi i lavori</a>
            {documents.cvPdf
              ? <a className="btn" href={cvHref} download>Scarica il CV</a>
              : <a className="btn" href={cvHref}>Vai al curriculum</a>}
          </div>
        </div>

        <div className="hero__rig" ref={rig}>
          <DvdCase ref={dvd} />
          <i className="hero__shadow" aria-hidden="true" />
        </div>

        <div className="hero__next" ref={next}>
          <div className="hero__nextbg">
            <img ref={nextImg} src="/img/viva-hero-1400.webp" srcSet="/img/viva-hero-900.webp 900w, /img/viva-hero-1400.webp 1400w"
              sizes="100vw" alt="" width={1400} height={716} loading="lazy" decoding="async" />
          </div>
          <article className="hero__card" ref={nextCard} aria-labelledby="hero-first">
            <p className="label"><span className="acc">01</span> / Primo progetto · {first.kind}</p>
            <h2 id="hero-first">{first.title}</h2>
            <p className="hero__idea">{first.idea}</p>
            {first.contribution && <p className="hero__mine"><b className="label acc">Il mio contributo</b> {first.contribution}</p>}
            <div className="hero__cta">
              <a className="btn btn--fill" href={`#${first.id}`}>Apri il caso</a>
              {viva && <a className="btn" href={viva.url} target="_blank" rel="noopener">{viva.label} <span aria-hidden="true">↗</span></a>}
            </div>
          </article>
        </div>

        <div className="hero__bar" ref={bar}>
          <button type="button" className="hero__play" onClick={() => api.current?.playToDisc()}>
            <span aria-hidden="true">▶</span> Apri il DVD
          </button>
          <span className="hero__track" aria-hidden="true"><span ref={progress} /></span>
          <a className="hero__skip" href={`#${first.id}`}>Salta a {first.title} <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </Scene>
  );
}
