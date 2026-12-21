import { useEffect, useRef, useState } from 'react';
import { videos } from '../../data/site';
import { gsap } from '../../lib/gsap';
import { useHas3d } from '../../lib/useHas3d';
import { SectionHead } from './SectionHead';
import { Scene } from '../../scenes/Scene';
import { seg, FLOW_MQ } from '../../scenes/layout';
import { useMedia } from '../../lib/useMedia';
import { useOverlay } from '../../lib/useOverlay';
import { createPortal } from 'react-dom';

/**
 * Video: la TV e il videoregistratore sono sulla scrivania 3D. Scorrendo, la cassetta «Forma & Colore»
 * entra nel lettore e il televisore si accende. Il player YouTube si carica solo con Play, dentro il
 * rettangolo dello schermo (.tvscreen, posizionato dalla regia 3D). Uscendo dalla scena, o scorrendo
 * indietro finché la cassetta esce, il player si chiude: tornando, la sequenza riparte uguale.
 * Senza 3D resta un fotogramma con Play.
 */
export function VideoSection() {
  const has3d = useHas3d();
  const flow = useMedia(FLOW_MQ);
  return has3d && flow ? <VideoFlow /> : <VideoStage />;
}

/** stato del player YouTube (dagli eventi del player, non dal clic): -1 non avviato, 0 finito, 1 in corsa, 2 pausa, 3 buffer, 5 pronto */
type Yt = 'loading' | 'playing' | 'paused' | 'ended';

/**
 * Telefono con la scrivania 3D: un solo player. Play sulla TV (o "Guarda il video") apre il video 16:9 in
 * sovraimpressione, che si allarga dallo schermo del televisore. Comandi nativi di YouTube; chiudendo
 * (pulsante, Escape, Indietro) il player si smonta, l'audio si ferma e la pagina resta dov'era.
 * Lo stato scritto segue gli eventi del player: finché non dice che sta andando, non si dichiara la riproduzione.
 */
function VideoFlow() {
  const v = videos[0];
  const [open, setOpen] = useState(false);
  const [yt, setYt] = useState<Yt>('loading');
  const [tvOn, setTvOn] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const dlg = useOverlay(open, setOpen);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      let d: { event?: string; info?: unknown };
      try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      const st = d.event === 'onStateChange' ? d.info : d.event === 'infoDelivery' ? (d.info as { playerState?: number } | null)?.playerState : undefined;
      if (typeof st !== 'number') return;
      if (st === 1) setYt('playing');
      else if (st === 2) setYt('paused');
      else if (st === 0) setYt('ended');
    };
    const onTv = (e: Event) => setTvOn((e as CustomEvent<boolean>).detail);
    addEventListener('message', onMsg);
    addEventListener('desk:tv', onTv);
    return () => { removeEventListener('message', onMsg); removeEventListener('desk:tv', onTv); };
  }, []);
  // la TV 3D mostra la riproduzione solo quando il player la conferma
  useEffect(() => { document.querySelector('.tvscreen')?.classList.toggle('is-playing', open && yt === 'playing'); }, [open, yt]);

  const watch = () => {
    setYt('loading');
    setOpen(true);
    // il riquadro si allarga dallo schermo del televisore
    const tv = document.querySelector<HTMLElement>('.tvscreen');
    requestAnimationFrame(() => {
      const b = box.current;
      if (!b || !tv || tv.style.visibility === 'hidden' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const a = tv.getBoundingClientRect(), z = b.getBoundingClientRect();
      if (!a.width || !z.width) return;
      b.style.transformOrigin = '0 0';
      b.animate([
        { transform: `translate(${a.left - z.left}px, ${a.top - z.top}px) scale(${a.width / z.width}, ${a.height / z.height})`, opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
    });
  };
  const onLoad = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'vhs', channel: 'widget' }), '*');
  const origin = typeof location !== 'undefined' ? encodeURIComponent(location.origin) : '';
  const msg = { loading: 'Caricamento del player. Se il video non parte da solo, tocca ▶ nel player.', playing: 'In riproduzione.', paused: 'In pausa.', ended: 'Video finito.' }[yt];

  return (
    <Scene id="video" label="Video" className="vid">
      <div className="vid__copy">
        <SectionHead n="03" label="Video · VHS 01" title={v.title} sub={v.subtitle} />
        {v.role && <p className="label acc vid__credit" data-enter>{v.role}</p>}
        <p className="vid__text" data-enter>{v.text}</p>
        <p className="vid__actions" data-enter>
          <button type="button" className="btn btn--fill" onClick={watch}><span aria-hidden="true">▶</span> Guarda il video</button>
          <a className="btn btn--ghost" href={v.url} target="_blank" rel="noopener">Apri su YouTube <span aria-hidden="true">↗</span></a>
        </p>
      </div>
      {/* schermo della TV nella finestra in alto: Play apre il player */}
      <div className="tvscreen">
        <button type="button" className="tvscreen__play" onClick={watch} tabIndex={tvOn ? 0 : -1} aria-label={`Guarda il video: ${v.fullTitle}`}>
          <span aria-hidden="true">▶</span> Play
        </button>
      </div>
      {createPortal(
        <dialog className="vdlg" ref={dlg} aria-labelledby="vdlg-h">
          <div className="vdlg__in">
            <div className="vdlg__bar">
              <h2 id="vdlg-h" className="label acc">{v.fullTitle}</h2>
              <button type="button" className="btn btn--ghost zdlg__x" onClick={() => setOpen(false)}>Chiudi <span aria-hidden="true">✕</span></button>
            </div>
            <div className="vplayer" ref={box}>
              {open && (
                <iframe ref={frame} onLoad={onLoad} src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${origin}`}
                  title={v.fullTitle} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
              )}
            </div>
            <p className="vdlg__foot">
              <span className="vid__state" aria-live="polite">{msg}</span>
              <a className="btn btn--ghost" href={v.url} target="_blank" rel="noopener">Apri su YouTube <span aria-hidden="true">↗</span></a>
            </p>
          </div>
        </dialog>, document.body)}
    </Scene>
  );
}

function VideoStage() {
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
      title={v.fullTitle} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" />
  );

  return (
    <Scene id="video" label="Video" className="vid">
      <div className="vid__copy">
        <SectionHead n="03" label="Video · VHS 01" title={v.title} sub={v.subtitle} />
        {v.role && <p className="label acc vid__credit" data-enter>{v.role}</p>}
        <p className="vid__text" data-enter>{v.text}</p>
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
            <button type="button" className="tvscreen__play" onClick={play} tabIndex={tvOn ? 0 : -1} aria-label={`Guarda il video: ${v.fullTitle}`}>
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
              <button type="button" className="vflat__play" onClick={play} aria-label={`Guarda il video: ${v.fullTitle}`}><span aria-hidden="true">▶</span> Play</button>
            </>
          )}
        </figure>
      )}
    </Scene>
  );
}
