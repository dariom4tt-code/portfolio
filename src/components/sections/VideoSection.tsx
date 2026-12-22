import { useEffect, useRef, useState } from 'react';
import { videos } from '../../data/site';
import { gsap } from '../../lib/gsap';
import { useHas3d } from '../../lib/useHas3d';
import { SectionHead } from './SectionHead';
import { Scene } from '../../scenes/Scene';
import { seg, FLOW_MQ, settle, whenSettled } from '../../scenes/layout';
import { useMedia } from '../../lib/useMedia';
import { useOverlay } from '../../lib/useOverlay';
import { createPortal } from 'react-dom';

/**
 * Video: la TV e il videoregistratore sono sulla scrivania 3D. La camera inquadra la TV, la cassetta «Forma & Colore»
 * entra nel lettore e il televisore mostra l'anteprima. "Guarda il video" (o un tocco sulla TV) porta la camera davanti
 * al vetro e il player YouTube si apre dentro la TV: un contenitore nero 4:3 allineato al vetro, con il video 16:9 intero
 * al centro e le bande nere sopra e sotto. Un solo player; schermo intero solo dal pulsante del player.
 * Uscendo dalla scena il player si smonta (l'audio si ferma) e la camera torna indietro.
 * Senza 3D la stessa TV frontale, disegnata in HTML.
 */
export function VideoSection() {
  const has3d = useHas3d();
  const flow = useMedia(FLOW_MQ);
  return has3d && flow ? <VideoFlow /> : <VideoStage />;
}

/** stato del player YouTube (dagli eventi del player, non dal clic) */
type Yt = 'loading' | 'playing' | 'paused' | 'ended';
/** idle: anteprima; zoom: la camera si avvicina; inline: player nella TV; overlay: lettore espanso */
type Mode = 'idle' | 'zoom' | 'inline' | 'overlay';
/** minimo di YouTube per un player incorporato (px): sotto, e solo allora, il lettore espanso */
const YT_MIN = 200;

/*
 * Rotazione che cambia impaginazione (telefono ↔ desktop): la TV si rimonta con l'altra versione della scena.
 * Se il video era in corso e la pagina resta sul video, il player riparte nella nuova TV dal secondo a cui era.
 */
const yt = { at: 0, resume: false, startAt: 0 };
const inVideo = () => document.documentElement.dataset.scene === 'video';
function useResume(modeRef: React.RefObject<Mode>, start: () => void) {
  const go = useRef(start);
  go.current = start;
  useEffect(() => {
    whenSettled(() => {
      if (!yt.resume) return;
      yt.resume = false;
      if (inVideo()) { yt.startAt = Math.floor(yt.at); go.current(); }
      else dispatchEvent(new CustomEvent('desk:tvzoom', { detail: false }));
    });
    return () => {
      if (modeRef.current === 'idle') return;
      if (settle.busy) yt.resume = true;
      else dispatchEvent(new CustomEvent('desk:tvzoom', { detail: false }));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** ascolta gli eventi del player YouTube (stato di riproduzione e secondo raggiunto) */
function useYtState(frame: React.RefObject<HTMLIFrameElement | null>, setYt: (s: Yt) => void) {
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      let d: { event?: string; info?: unknown };
      try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      const t = d.event === 'infoDelivery' ? (d.info as { currentTime?: number } | null)?.currentTime : undefined;
      if (typeof t === 'number') yt.at = t;
      const st = d.event === 'onStateChange' ? d.info : d.event === 'infoDelivery' ? (d.info as { playerState?: number } | null)?.playerState : undefined;
      if (typeof st !== 'number') return;
      if (st === 1) setYt('playing');
      else if (st === 2) setYt('paused');
      else if (st === 0) setYt('ended');
    };
    addEventListener('message', onMsg);
    return () => removeEventListener('message', onMsg);
  }, [frame, setYt]);
}

function Player({ frame }: { frame: React.RefObject<HTMLIFrameElement | null> }) {
  const v = videos[0];
  const origin = typeof location !== 'undefined' ? encodeURIComponent(location.origin) : '';
  // il secondo di partenza si fissa quando il player nasce (cambiarlo dopo ricaricherebbe il video)
  const [start] = useState(() => { const s = yt.startAt; yt.startAt = 0; return s > 2 ? `&start=${s}` : ''; });
  const onLoad = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'vhs', channel: 'widget' }), '*');
  return (
    <iframe ref={frame} onLoad={onLoad} src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${origin}${start}`}
      title={v.fullTitle} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
  );
}

const ytMsg = { loading: 'Caricamento del player. Se il video non parte da solo, tocca ▶ nel player.', playing: 'In riproduzione.', paused: 'In pausa.', ended: 'Video finito.' };

/** testi della scena: titolo, credito (una volta sola), didascalia, un solo comando; YouTube dopo il primo tentativo */
function VideoCopy({ playing, tried, onWatch, onStop, status }: { playing: boolean; tried: boolean; onWatch: () => void; onStop: () => void; status?: string }) {
  const v = videos[0];
  return (
    <div className="vid__copy">
      <SectionHead n="03" label="Video · VHS 01" title={v.title} sub={v.subtitle} />
      {v.role && <p className="label acc vid__credit" data-enter>{v.role}</p>}
      <p className="vid__text" data-enter>{v.text}</p>
      <p className="vid__actions" data-enter>
        {/* un solo pulsante (il focus resta lì quando cambia stato) */}
        <button type="button" className={`btn${playing ? '' : ' btn--fill'}`} onClick={playing ? onStop : onWatch}>
          <span aria-hidden="true">{playing ? '■' : '▶'}</span> {playing ? 'Ferma il video' : 'Guarda il video'}
        </button>
        {tried && <a className="btn btn--ghost" href={v.url} target="_blank" rel="noopener">Apri su YouTube <span aria-hidden="true">↗</span></a>}
      </p>
      {tried && status && <p className="vid__state" aria-live="polite">{status}</p>}
    </div>
  );
}

/**
 * Telefono con la scrivania 3D: un solo player, nella TV. Il comando sulla TV è un doppione per il tocco
 * (fuori dal tab e dai lettori di schermo): il comando vero è "Guarda il video".
 */
function VideoFlow() {
  const v = videos[0];
  const [mode, setMode] = useState<Mode>('idle');
  const [tried, setTried] = useState(false);
  const [yt, setYt] = useState<Yt>('loading');
  const frame = useRef<HTMLIFrameElement>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  useYtState(frame, setYt);

  const stop = () => {
    if (modeRef.current === 'idle') return;
    setMode('idle');
    dispatchEvent(new CustomEvent('desk:tvzoom', { detail: false }));
  };
  const dlg = useOverlay(mode === 'overlay', (o) => { if (!o) stop(); });
  const watch = () => {
    setTried(true); setYt('loading'); setMode('zoom');
    dispatchEvent(new CustomEvent('desk:tvzoom', { detail: true }));
  };
  useResume(modeRef, watch);

  useEffect(() => {
    // avvicinata la TV: si misura il vetro vero (dopo lo zoom e dopo l'impaginazione); il player lo riempie.
    // Il lettore espanso si apre solo se il vetro resta sotto il minimo di YouTube, non per la sola larghezza.
    // Dopo una rotazione il vetro si ridimensiona per qualche fotogramma: si rimisura per poco prima di ripiegare.
    const onZoomed = () => {
      let tries = 0;
      const measure = () => {
        if (modeRef.current !== 'zoom') return;
        const r = document.querySelector('.tvscreen')?.getBoundingClientRect();
        const ok = !!r && r.width >= YT_MIN && r.height >= YT_MIN;
        if (ok || ++tries > 12 && !settle.busy) setMode(ok ? 'inline' : 'overlay');
        else setTimeout(measure, 80);
      };
      requestAnimationFrame(() => requestAnimationFrame(measure));
    };
    // uscendo dalla scena l'audio si ferma e la camera torna indietro (a pagina sistemata: ruotando lo scroll salta)
    const onBand = (e: Event) => {
      if ((e as CustomEvent<string>).detail === 'video' || modeRef.current === 'overlay') return;
      whenSettled(() => { if (document.documentElement.dataset.band !== 'video' && modeRef.current !== 'overlay') stop(); });
    };
    addEventListener('desk:tvzoomed', onZoomed);
    addEventListener('bandchange', onBand);
    return () => { removeEventListener('desk:tvzoomed', onZoomed); removeEventListener('bandchange', onBand); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // la TV 3D resta scura sotto il player
  useEffect(() => { document.querySelector('.tvscreen')?.classList.toggle('is-playing', mode === 'inline'); }, [mode]);

  const playing = mode !== 'idle';
  const win = (
    <div className="tvscreen">
      {mode === 'inline' ? <div className="tvscreen__vid"><Player frame={frame} /></div> : (
        <button type="button" className="tvscreen__hit" onClick={watch} tabIndex={-1} aria-hidden="true" disabled={playing} />
      )}
    </div>
  );
  return (
    <Scene id="video" label="Video" className="vid" win={win}>
      <VideoCopy playing={playing} tried={tried} onWatch={watch} onStop={stop} status={mode === 'zoom' ? 'La TV si avvicina…' : ytMsg[yt]} />
      {createPortal(
        <dialog className="vdlg" ref={dlg} aria-labelledby="vdlg-h">
          <div className="vdlg__in">
            <div className="vdlg__bar">
              <h2 id="vdlg-h" className="label acc">{v.fullTitle}</h2>
              <button type="button" className="btn btn--ghost zdlg__x" onClick={stop}>Chiudi <span aria-hidden="true">✕</span></button>
            </div>
            <div className="vplayer">{mode === 'overlay' && <Player frame={frame} />}</div>
            <p className="vdlg__foot">
              <span className="vid__state" aria-live="polite">{ytMsg[yt]}</span>
              {tried && <a className="btn btn--ghost" href={v.url} target="_blank" rel="noopener">Apri su YouTube <span aria-hidden="true">↗</span></a>}
            </p>
          </div>
        </dialog>, document.body)}
    </Scene>
  );
}

/** Desktop (e senza 3D): la TV a destra del testo; "Guarda il video" avvicina la TV e il player si apre nella cornice */
function VideoStage() {
  const has3d = useHas3d();
  const [mode, setMode] = useState<Mode>('idle');
  const [tried, setTried] = useState(false);
  const [tvOn, setTvOn] = useState(() => document.documentElement.dataset.tv === 'on');
  const [yt, setYt] = useState<Yt>('loading');
  const frame = useRef<HTMLIFrameElement>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  useYtState(frame, setYt);

  const stop = () => {
    if (modeRef.current === 'idle') return;
    setMode('idle');
    if (has3d) dispatchEvent(new CustomEvent('desk:tvzoom', { detail: false }));
  };
  useEffect(() => {
    // uscendo dalla scena (o se la TV si spegne) il video si ferma; a pagina sistemata, se si è ruotato lo schermo
    const onScene = (e: Event) => { if ((e as CustomEvent<string>).detail !== 'video') whenSettled(() => { if (!inVideo()) stop(); }); };
    const onTv = (e: Event) => {
      const on = (e as CustomEvent<boolean>).detail;
      setTvOn(on);
      if (!on) whenSettled(() => { if (document.documentElement.dataset.tv !== 'on') stop(); });
    };
    const onZoomed = () => { if (modeRef.current === 'zoom') setMode('inline'); };
    addEventListener('scenechange', onScene);
    addEventListener('desk:tv', onTv);
    addEventListener('desk:tvzoomed', onZoomed);
    return () => { removeEventListener('scenechange', onScene); removeEventListener('desk:tv', onTv); removeEventListener('desk:tvzoomed', onZoomed); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [has3d]);
  useEffect(() => { document.querySelector('.tvscreen')?.classList.toggle('is-playing', mode === 'inline'); }, [mode]);

  // "Guarda il video": se la cassetta non è ancora nel lettore, la sequenza scorre fino alla TV accesa; poi la TV si avvicina
  const play = () => {
    setTried(true); setYt('loading');
    if (!has3d) {
      // senza 3D: la TV HTML entra in vista (salto immediato, nessuna animazione)
      setMode('inline');
      requestAnimationFrame(() => document.querySelector('.vflat')?.scrollIntoView({ block: 'nearest', behavior: 'auto' }));
      return;
    }
    const zoom = () => { setMode('zoom'); dispatchEvent(new CustomEvent('desk:tvzoom', { detail: true })); };
    // la TV è accesa sull'anteprima tra 0,62 e 0,86 del tratto (Desk): si guarda la posizione, non solo lo stato,
    // che dopo una rotazione può essere ancora quello dell'altra impaginazione
    const s = seg('video'), f = (scrollY - s.start) / Math.max(1, s.end - s.start);
    if (tvOn && f >= 0.64 && f <= 0.84) { zoom(); return; }
    gsap.to(window, { scrollTo: { y: s.start + (s.end - s.start) * 0.8, autoKill: true }, duration: 1.6, ease: 'power2.inOut', onComplete: zoom });
  };
  useResume(modeRef, () => play());
  const playing = mode !== 'idle';

  return (
    <Scene id="video" label="Video" className="vid">
      <VideoCopy playing={playing} tried={tried} onWatch={play} onStop={stop} status={mode === 'zoom' ? 'La TV si avvicina…' : ytMsg[yt]} />
      {has3d && <p className="label vid__hint" aria-hidden="true">Scorri: la cassetta entra nel videoregistratore</p>}

      {/* schermo della TV 3D: il player si apre qui, contenitore 4:3 nero con il video 16:9 intero */}
      {has3d && (
        <div className="tvscreen">
          {mode === 'inline' ? <div className="tvscreen__vid"><Player frame={frame} /></div> : (
            <button type="button" className="tvscreen__hit" onClick={play} tabIndex={-1} aria-hidden="true" disabled={playing || !tvOn} />
          )}
        </div>
      )}

      {/* senza 3D: la stessa TV frontale in HTML, vetro 4:3 con il fotogramma (o il player) 16:9 intero */}
      {!has3d && (
        <figure className={`vflat${mode === 'inline' ? ' is-playing' : ''}`} data-enter>
          <div className="vflat__glass">
            {mode === 'inline' ? <Player frame={frame} /> : (
              <>
                <img src={videos[0].poster.src} alt={videos[0].poster.alt} width={videos[0].poster.w} height={videos[0].poster.h} loading="lazy" decoding="async" />
                <button type="button" className="vflat__play" onClick={play} aria-label={`Guarda il video: ${videos[0].fullTitle}`}><span aria-hidden="true">▶</span> Play</button>
              </>
            )}
          </div>
        </figure>
      )}
    </Scene>
  );
}
