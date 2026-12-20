import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReduced } from '../lib/gsap';

/**
 * Accensione iniziale: un attimo di disturbo TV, poi l'immagine si apre da una riga orizzontale
 * e compare la prima schermata. Dura poco più di un secondo, non blocca lo scroll e si salta
 * con un tasto, un clic o la rotella. Non parte con movimento ridotto né arrivando da un link diretto.
 */
export function TvIntro() {
  const [show, setShow] = useState(() => !prefersReduced() && !location.hash && scrollY < 10);
  const root = useRef<HTMLDivElement>(null);
  const noise = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!show) return;
    const el = root.current!, cv = noise.current!;
    const g = cv.getContext('2d')!;
    const img = g.createImageData(cv.width, cv.height);
    let raf = 0;
    const paint = () => {
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() * 255;
        d[i] = v * 0.86; d[i + 1] = v; d[i + 2] = v * 0.9; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      raf = requestAnimationFrame(paint);
    };
    paint();

    const q = gsap.utils.selector(el);
    const tl = gsap.timeline({ onComplete: () => setShow(false) })
      .set(q('.tvi__line'), { scaleX: 0, autoAlpha: 0 })
      .to(q('.tvi__noise'), { autoAlpha: 1, duration: 0.12 })
      .to(q('.tvi__roll'), { yPercent: 100, duration: 0.7, ease: 'none' }, 0)
      // il disturbo collassa in una riga luminosa
      .to(q('.tvi__noise'), { scaleY: 0.004, duration: 0.22, ease: 'power3.in' }, 0.62)
      .to(q('.tvi__line'), { autoAlpha: 1, scaleX: 1, duration: 0.12 }, 0.76)
      .set(q('.tvi__noise'), { autoAlpha: 0 }, 0.86)
      // la riga si apre e mostra la prima schermata
      .to(q('.tvi__half--t'), { yPercent: -100, duration: 0.5, ease: 'power3.inOut' }, 0.9)
      .to(q('.tvi__half--b'), { yPercent: 100, duration: 0.5, ease: 'power3.inOut' }, 0.9)
      .to(q('.tvi__line'), { autoAlpha: 0, scaleY: 30, duration: 0.4, ease: 'power2.out' }, 0.92);

    const skip = () => tl.progress(1);
    addEventListener('wheel', skip, { passive: true, once: true });
    addEventListener('keydown', skip, { once: true });
    addEventListener('pointerdown', skip, { once: true });
    addEventListener('touchstart', skip, { passive: true, once: true });
    return () => {
      cancelAnimationFrame(raf); tl.kill();
      removeEventListener('wheel', skip); removeEventListener('keydown', skip);
      removeEventListener('pointerdown', skip); removeEventListener('touchstart', skip);
    };
  }, [show]);

  if (!show) return null;
  return (
    <div className="tvi" ref={root} aria-hidden="true">
      <i className="tvi__half tvi__half--t" />
      <i className="tvi__half tvi__half--b" />
      <div className="tvi__noise">
        <canvas ref={noise} width={160} height={100} />
        <i className="tvi__roll" />
        <span className="tvi__osd">CH 00 · NO SIGNAL</span>
      </div>
      <i className="tvi__line" />
    </div>
  );
}
