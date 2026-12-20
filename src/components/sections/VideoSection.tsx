import { useEffect, useState } from 'react';
import { videos } from '../../data/site';
import { gsap } from '../../lib/gsap';
import { useHas3d } from '../../lib/useHas3d';
import { SectionHead } from './SectionHead';
import { Scene } from '../../scenes/Scene';
import { seg } from '../../scenes/layout';

/**
 * Video: la TV e il videoregistratore sono sulla scrivania 3D. Scorrendo, la cassetta «Forma & Colore»
 * entra nel lettore e il televisore si accende. Il player YouTube si carica solo con Play, dentro il
 * rettangolo dello schermo (.tvscreen, posizionato dalla regia 3D). Uscendo dalla scena, o scorrendo
 * indietro finché la cassetta esce, il player si chiude: tornando, la sequenza riparte uguale.
 * Senza 3D resta un fotogramma con Play.
 */
export function VideoSection() {
  const v = videos[0];
  const has3d = useHas3d();
  const [playing, setPlaying] = useState(false);
  const [tvOn, setTvOn] = useState(false);

  useEffect(() => {
    const onScene = (e: Event) => { if ((e as CustomEvent<string>).detail !== 'video') setPlaying(false); };
    const onTv = (e: Event) => { const on = (e as CustomEvent<boolean>).detail; setTvOn(on); if (!on) setPlaying(false); };
    addEventListener('scenechange', onScene);
    addEventListener('desk:tv', onTv);
    return () => { removeEventListener('scenechange', onScene); removeEventListener('desk:tv', onTv); };
  }, []);

  // "Guarda il video": se la cassetta non è ancora nel lettore, la sequenza scorre fino alla TV accesa
  const play = () => {
    if (!has3d || tvOn) { setPlaying(true); return; }
    const s = seg('video');
    gsap.to(window, {
      scrollTo: { y: s.start + (s.end - s.start) * 0.8, autoKill: true }, duration: 1.6, ease: 'power2.inOut',
      onComplete: () => setPlaying(true),
    });
  };

  const iframe = (
    <iframe src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?autoplay=1&playsinline=1&rel=0`}
      title={`${v.title} · ${v.subtitle}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" />
  );

  return (
    <Scene id="video" label="Video" className="vid">
      <div className="vid__copy">
        <SectionHead n="03" label="Video · VHS 01" title={v.title} sub={v.subtitle} />
        {v.role && <p className="label acc">{v.role}</p>}
        <p className="vid__actions" data-enter>
          {!playing && <button type="button" className="btn btn--fill" onClick={play}><span aria-hidden="true">▶</span> Guarda il video</button>}
          {playing && <button type="button" className="btn" onClick={() => setPlaying(false)}><span aria-hidden="true">■</span> Ferma il video</button>}
          <a className="btn btn--ghost" href={v.url} target="_blank" rel="noopener">Apri su YouTube <span aria-hidden="true">↗</span></a>
        </p>
        {has3d && <p className="label vid__hint" aria-hidden="true">Scorri: la cassetta entra nel videoregistratore</p>}
      </div>

      {/* schermo della TV 3D: il player si appoggia qui */}
      {has3d && (
        <div className={`tvscreen${playing ? ' is-playing' : ''}`}>
          {playing ? iframe : (
            <button type="button" className="tvscreen__play" onClick={play} tabIndex={tvOn ? 0 : -1} aria-label={`Riproduci ${v.title}`}>
              <span aria-hidden="true">▶</span> Play
            </button>
          )}
        </div>
      )}

      {/* senza 3D: un fotogramma e Play */}
      {!has3d && (
        <figure className="vflat" data-enter>
          {playing ? iframe : (
            <>
              <img src={v.poster.src} alt={v.poster.alt} width={v.poster.w} height={v.poster.h} loading="lazy" decoding="async" />
              <button type="button" className="vflat__play" onClick={play} aria-label={`Riproduci ${v.title}`}><span aria-hidden="true">▶</span> Play</button>
            </>
          )}
        </figure>
      )}
    </Scene>
  );
}
