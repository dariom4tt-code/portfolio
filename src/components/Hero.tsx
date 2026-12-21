import { useRef, useState } from 'react';
import { gsap, useGSAP } from '../lib/gsap';
import { createHeroTimeline } from '../animations/heroTimeline';
import { DvdCase, chapters } from './DvdCase';
import { person } from '../data/site';
import { Scene } from '../scenes/Scene';

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const rig = useRef<HTMLDivElement>(null);
  const magnet = useRef<HTMLDivElement>(null);
  const dvd = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const api = useRef<{ playToOpen: () => void; close: () => void } | null>(null);
  const index = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);

  useGSAP(() => {
    api.current = createHeroTimeline({
      section: section.current!, pin: pin.current!, copy: copy.current!, rig: rig.current!, magnet: magnet.current!,
      dvd: dvd.current!, bar: bar.current!, progress: progress.current!, index: index.current!, onOpen: setOpen,
    });

    // la custodia si gira verso il mouse quando le passa vicino (solo mouse, solo a custodia chiusa)
    const mm = gsap.matchMedia();
    mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const m = magnet.current!;
      const rx = gsap.quickTo(m, 'rotationX', { duration: 0.6, ease: 'power3.out' });
      const ry = gsap.quickTo(m, 'rotationY', { duration: 0.6, ease: 'power3.out' });
      const tx = gsap.quickTo(m, 'x', { duration: 0.8, ease: 'power3.out' });
      const ty = gsap.quickTo(m, 'y', { duration: 0.8, ease: 'power3.out' });
      const move = (e: PointerEvent) => {
        const b = m.getBoundingClientRect();
        const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        const dx = e.clientX - cx, dy = e.clientY - cy;
        const reach = Math.max(b.width, b.height) * 1.3;
        const near = scrollY < 40 ? Math.max(0, 1 - Math.hypot(dx, dy) / reach) : 0;
        const k = Math.min(1, near * 1.6);
        ry((dx / reach) * 22 * k); rx((-dy / reach) * 16 * k);
        tx((dx / reach) * 26 * k); ty((dy / reach) * 18 * k);
      };
      const leave = () => { rx(0); ry(0); tx(0); ty(0); };
      addEventListener('pointermove', move, { passive: true });
      document.addEventListener('pointerleave', leave);
      const off = () => { if (scrollY > 40) leave(); };
      addEventListener('scroll', off, { passive: true });
      return () => { removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); removeEventListener('scroll', off); };
    });
  }, { scope: section });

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
          <p className="hero__line"><span>{person.intro[0]}</span> <span>{person.intro[1]}</span></p>
          <div className="hero__cta">
            <a className="btn btn--fill" href="#quaderno">Lavori grafici</a>
            <a className="btn" href="#progetti">Progetti di marketing</a>
          </div>
        </div>

        <div className="hero__rig" ref={rig}>
          <div className="hero__magnet" ref={magnet}>
            <DvdCase ref={dvd} />
          </div>
          <i className="hero__shadow" aria-hidden="true" />
        </div>

        {/* telefono: indice in HTML della custodia aperta, con voci grandi */}
        <nav className="hero__index" ref={index} aria-label="Indice del DVD, voci grandi">
          <ol>
            {chapters.map((c, i) => (
              <li key={c.label}><a href={c.href} tabIndex={open ? 0 : -1}><span>0{i + 1}</span>{c.label}</a></li>
            ))}
          </ol>
        </nav>

        <div className="hero__bar" ref={bar}>
          <button type="button" className="hero__play" onClick={() => (open ? api.current?.close() : api.current?.playToOpen())}>
            <span aria-hidden="true">{open ? '■' : '▶'}</span> {open ? 'Chiudi DVD' : 'Apri il DVD'}
          </button>
          <span className="hero__track" aria-hidden="true"><span ref={progress} /></span>
          <a className="hero__skip" href="#profilo">Chi sono <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </Scene>
  );
}
