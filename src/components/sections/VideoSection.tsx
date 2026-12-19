import { useEffect, useRef, useState } from 'react';
import { videos } from '../../data/site';
import { gsap, useGSAP, MQ } from '../../lib/gsap';
import { SectionHead } from './SectionHead';
import { Scene } from '../../scenes/Scene';
import { seg } from '../../scenes/layout';

/**
 * VHS e CRT: con lo scroll la cassetta entra nel lettore e il televisore si accende con un breve disturbo.
 * La sequenza mostra solo un fotogramma. Il player YouTube si carica quando l'utente preme Play;
 * a quel punto disturbo, righe e riflessi vengono rimossi e la sequenza si ferma sullo stato finale.
 */
export function VideoSection() {
  const v = videos[0];
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useGSAP(() => {
    const q = gsap.utils.selector(root);
    const mm = gsap.matchMedia();
    mm.add({ d: MQ.desktop, m: MQ.mobile }, (ctx) => {
      const mobile = !!ctx.conditions?.m;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          start: () => seg('video').start, end: () => seg('video').end, scrub: 0.6, invalidateOnRefresh: true,
          // il disturbo anima solo mentre la scena è sullo schermo
          onToggle: (self) => root.current?.classList.toggle('is-live', self.isActive),
        },
      });
      tl.fromTo(q('.tape'), { x: mobile ? '18vw' : '34vw', y: mobile ? '-6vh' : '-14vh', rotation: mobile ? 6 : 12 },
        { x: 0, y: 0, rotation: 0, duration: 1.8, ease: 'power2.out' }, 0)
        .to(q('.vcr__flap'), { rotationX: -70, duration: 0.4 }, 1.5)
        .to(q('.tape__body'), { yPercent: 102, duration: 0.9, ease: 'power1.in' }, 1.8)
        .to(q('.vcr__flap'), { rotationX: 0, duration: 0.3 }, 2.7)
        .to(q('.vcr__led'), { backgroundColor: '#A7E8A1', boxShadow: '0 0 10px #A7E8A1', duration: 0.15 }, 2.75)
        .to(q('.vcr__display'), { color: '#A7E8A1', duration: 0.15 }, 2.75)
        .addLabel('on', 3)
        .fromTo(q('.tv__line'), { scaleX: 0, scaleY: 0.004, autoAlpha: 1 }, { scaleX: 1, duration: 0.3 }, 'on')
        .to(q('.tv__line'), { scaleY: 1, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 'on+=0.3')
        .fromTo(q('.tv__off'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.4 }, 'on+=0.4')
        .fromTo(q('.tv__noise'), { autoAlpha: 0 }, { autoAlpha: 0.85, duration: 0.2 }, 'on+=0.35')
        .to(q('.tv__noise'), { autoAlpha: 0.08, duration: 0.7 }, 'on+=0.6')
        .fromTo(q('.tv__osd, .tv__play'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.1 }, 'on+=1')
        .to({}, { duration: 2.4 }); // il televisore resta acceso: c'è tempo per premere Play
      tlRef.current = tl;
      return () => { tlRef.current = null; };
    });
  }, { scope: root });

  // Play: porta la scena allo stato finale e smette di seguire lo scroll
  const play = () => {
    const tl = tlRef.current;
    if (tl) { tl.scrollTrigger?.kill(); tl.progress(1); }
    root.current?.classList.remove('is-live');
    setPlaying(true);
  };

  // se il video esce dallo schermo, va in pausa
  useEffect(() => {
    if (!playing || !root.current) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*');
    }, { threshold: 0.2 });
    io.observe(root.current.querySelector('.tv')!);
    return () => io.disconnect();
  }, [playing]);

  return (
    <Scene id="video" label="Video" className={`crt${playing ? ' is-playing' : ''}`} ref={root} flush>
      <div className="crt__pin">
        <div className="crt__copy">
          <div><SectionHead n="03" label="Video · VHS 01" title={v.title} sub={v.subtitle} /></div>
          {v.role && <p className="label acc">{v.role}</p>}
          <p className="crt__actions">
            {!playing && <button type="button" className="btn btn--fill" onClick={play}><span aria-hidden="true">▶</span> Guarda il video</button>}
            <a className="btn btn--ghost" href={v.url} target="_blank" rel="noopener">Apri su YouTube <span aria-hidden="true">↗</span></a>
          </p>
          <p className="label crt__hint" aria-hidden="true">Scorri: la cassetta entra nel lettore</p>
        </div>

        <div className="crt__set" data-enter>
          <div className="crt__floor" aria-hidden="true" />
          <div className="tv">
            <div className="tv__shell">
              <div className="tv__bezel">
                <div className="tv__glass">
                  <div className="tv__content">
                    {playing ? (
                      <iframe ref={frame} src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?autoplay=1&playsinline=1&rel=0&enablejsapi=1`}
                        title={`${v.title} · ${v.subtitle}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" />
                    ) : (
                      <img src={v.poster.src} alt={v.poster.alt} width={v.poster.w} height={v.poster.h} loading="lazy" decoding="async" />
                    )}
                  </div>
                  <i className="tv__noise" aria-hidden="true" />
                  <i className="tv__scan" aria-hidden="true" />
                  <i className="tv__off" aria-hidden="true" />
                  <i className="tv__line" aria-hidden="true" />
                  <i className="tv__glare" aria-hidden="true" />
                  <span className="tv__osd" aria-hidden="true">CH 03 · VHS · 4:3</span>
                  {!playing && (
                    <button type="button" className="tv__play" onClick={play} aria-label={`Riproduci ${v.title}`}>
                      <span aria-hidden="true">▶</span> Play
                    </button>
                  )}
                </div>
              </div>
              <div className="tv__panel" aria-hidden="true">
                <i className="tv__knob" /><i className="tv__knob tv__knob--s" />
                <i className="tv__grille" />
              </div>
            </div>
          </div>
          <div className="vcr" aria-hidden="true">
            <div className="vcr__slot"><i className="vcr__flap" /></div>
            <span className="vcr__display">{playing ? '▶ PLAY' : '■ STOP'} · 00:00</span>
            <i className="vcr__led" />
            <div className="tape">
              <div className="tape__body">
                <div className="tape__label"><small>VHS 01</small><b>{v.title}</b></div>
                <i className="tape__win"><i /><i /></i>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Scene>
  );
}
