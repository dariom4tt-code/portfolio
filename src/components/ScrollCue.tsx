import { useEffect, useRef, useState } from 'react';
import { stage, sceneAt, dfAt, SCENES } from '../scenes/layout';

/*
 * Telefono (scene in flusso): orientamento mentre si scorre.
 *  - barra di avanzamento sotto l'intestazione, divisa per capitoli (01–07), sottile: non toglie spazio alla scena;
 *    entrando in un capitolo il suo nome compare per un attimo sotto la barra;
 *  - invito "Scorri per continuare": compare in basso se la pagina resta ferma per qualche secondo (non in apertura,
 *    che ha il suo, né in fondo); dove c'è qualcosa da toccare aggiunge cosa si può aprire. Sparisce al primo gesto.
 * Solo indicazioni visive (aria-hidden): i comandi veri restano nella pagina.
 */
const pad = (n: number) => String(n).padStart(2, '0');
/** cosa si può aprire in ogni capitolo (oltre a scorrere) */
const TAP: Record<string, string> = {
  profilo: 'o tocca il fascicolo per ingrandirlo',
  quaderno: 'o tocca «Apri il quaderno»',
  video: 'o tocca «Guarda il video»',
  progetti: 'o tocca un progetto per aprirlo',
};
/*
 * Quando compare (ms di pagina ferma): dove la scena aspetta lo scroll (oggetto da solo, catalogo, inizio di un
 * capitolo) WAIT; mentre si legge (testo sotto la scena) READ, per non coprire chi sta leggendo; nello stesso
 * capitolo, dopo averlo già mostrato, AGAIN.
 */
const WAIT = 3000, READ = 12000, AGAIN = 12000;
/** si sta leggendo: righe di testo visibili sotto la fascia della scena per almeno un quarto dello schermo */
function reading() {
  const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--band')) || innerHeight * 0.45;
  let h = 0;
  document.querySelectorAll<HTMLElement>('.scene__content p, .scene__content li, .scene__content h2, .scene__content h3, .scene__content dd').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.height > 0) h += Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, top));
  });
  return h > innerHeight * 0.25;
}

export function ScrollCue() {
  const bar = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [cue, setCue] = useState<{ show: boolean; tap: string | null }>({ show: false, tap: null });
  const [chapter, setChapter] = useState<{ i: number; t: number } | null>(null);

  useEffect(() => {
    let raf = 0, idle = 0, shownIn = -1, lastI = -1, ready = false;
    const blocked = () => {
      const r = document.documentElement;
      return document.hidden || r.classList.contains('is-locked') || r.classList.contains('menu-open') || !!document.querySelector('dialog[open]');
    };
    const tapFor = (i: number) => {
      const id = stage.segs[i]?.id;
      if (id === 'darioflix') return dfAt(scrollY).phase === 'cat' ? 'o tocca una locandina' : null;
      return TAP[id] ?? null;
    };
    const arm = () => {
      clearTimeout(idle);
      if (!stage.flow) return;
      const i = sceneAt(scrollY);
      idle = window.setTimeout(() => {
        const max = document.documentElement.scrollHeight - innerHeight;
        if (blocked() || !stage.flow || scrollY < innerHeight * 0.5 || scrollY > max - 40) return arm();
        setCue({ show: true, tap: tapFor(sceneAt(scrollY)) });
        shownIn = sceneAt(scrollY);
      }, shownIn === i ? AGAIN : reading() ? READ : WAIT);
    };
    const paint = () => {
      raf = 0;
      const flow = stage.flow && stage.segs.length > 1;
      setOn(flow);
      if (!flow) return;
      const s = stage.segs, y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      // capitolo i (1–7): dall'uscita dal precedente alla sua fine (l'ultimo fino al fondo della pagina)
      const el = bar.current;
      if (el) {
        for (let i = 1; i < s.length; i++) {
          const a = s[i - 1].end, b = i === s.length - 1 ? Math.max(a + 1, max) : s[i].end;
          el.style.setProperty(`--p${i}`, String(Math.min(1, Math.max(0, (y - a) / Math.max(1, b - a)))));
        }
      }
      const i = sceneAt(y);
      if (i !== lastI) {
        // il nome compare solo cambiando capitolo scorrendo (non al primo caricamento)
        if (ready && i > 0) setChapter({ i, t: Date.now() });
        lastI = i; ready = true;
      }
    };
    const onScroll = () => {
      setCue((c) => (c.show ? { ...c, show: false } : c));
      if (!raf) raf = requestAnimationFrame(paint);
      arm();
    };
    const onTouch = () => { setCue((c) => (c.show ? { ...c, show: false } : c)); arm(); };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    addEventListener('touchstart', onTouch, { passive: true });
    // la regia si misura dopo il primo disegno: si ridisegna appena pronta
    const t0 = window.setTimeout(() => { paint(); arm(); }, 600);
    return () => {
      clearTimeout(idle); clearTimeout(t0); cancelAnimationFrame(raf);
      removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); removeEventListener('touchstart', onTouch);
    };
  }, []);

  // il nome del capitolo resta 1,6 s
  useEffect(() => {
    if (!chapter) return;
    const t = window.setTimeout(() => setChapter((c) => (c && c.t === chapter.t ? null : c)), 1600);
    return () => clearTimeout(t);
  }, [chapter]);

  if (!on) return null;
  return (
    <>
      <div className="pbar" ref={bar} aria-hidden="true">
        {SCENES.slice(1).map((s, k) => <i key={s.id} style={{ ['--k' as string]: `var(--p${k + 1},0)` }} />)}
        <span className={`pbar__name${chapter ? ' is-on' : ''}`}>
          {chapter && <><b>{pad(chapter.i)}</b> {SCENES[chapter.i]?.label}</>}
        </span>
      </div>
      <div className={`cue${cue.show ? ' is-on' : ''}`} aria-hidden="true">
        <span className="cue__main">Scorri per continuare <i>↓</i></span>
        {cue.tap && <span className="cue__tap">{cue.tap}</span>}
      </div>
    </>
  );
}
