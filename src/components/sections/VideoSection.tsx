import { useState } from 'react';
import { videos } from '../../data/site';
import { SectionHead } from './SectionHead';

/* Versione base: fotogramma + Play. Il player esterno si carica solo al clic. La scena VHS/CRT arriva dopo la revisione. */
export function VideoSection() {
  const v = videos[0];
  const [playing, setPlaying] = useState(false);
  return (
    <section className="sec" id="video" aria-labelledby="video-h">
      <div id="video-h"><SectionHead n="03" label="Video" title={v.title} sub={v.subtitle} /></div>
      <div className="vid">
        {playing ? (
          <iframe src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?autoplay=1&playsinline=1&rel=0`} title={`${v.title} · ${v.subtitle}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        ) : (
          <button type="button" className="vid__poster" onClick={() => setPlaying(true)} aria-label={`Riproduci ${v.title}`}>
            <img src={v.poster.src} alt={v.poster.alt} width={v.poster.w} height={v.poster.h} loading="lazy" decoding="async" />
            <span className="vid__play"><span aria-hidden="true">▶</span> Play</span>
          </button>
        )}
      </div>
      <p className="vid__links">
        {v.role && <span className="label">{v.role}</span>}
        <a className="btn btn--ghost" href={v.url} target="_blank" rel="noopener">Apri su YouTube <span aria-hidden="true">↗</span></a>
      </p>
    </section>
  );
}
