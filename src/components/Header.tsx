import { useEffect, useRef, useState } from 'react';
import { nav, brand } from '../data/site';

/**
 * Intestazione: logo a sinistra; a destra Contatti e il menu (anche su desktop).
 * Il menu copre lo schermo con il retino del sito e le voci numerate entrano una dopo l'altra.
 * Escape chiude e riporta il focus al pulsante; il Tab resta dentro il menu finché è aperto.
 */
export function Header() {
  const [open, setOpen] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const focusables = () => [burger.current!, ...Array.from(panel.current!.querySelectorAll<HTMLElement>('a[href]'))];
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); burger.current?.focus(); return; }
      if (e.key === 'Tab') {
        const f = focusables(), i = f.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === -1 || i === f.length - 1 ? 0 : i + 1);
        e.preventDefault(); f[next].focus();
        return;
      }
      // la pagina sotto non scorre con i tasti mentre il menu è aperto
      if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) e.preventDefault();
    };
    // niente overflow sul body: toglierebbe la barra di scorrimento e farebbe rimisurare la regia
    const stop = (e: Event) => {
      const m = panel.current!;
      if (m.contains(e.target as Node) && m.scrollHeight > m.clientHeight + 1) return; // menu più alto dello schermo: scorre lui
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    addEventListener('wheel', stop, { passive: false });
    addEventListener('touchmove', stop, { passive: false });
    document.documentElement.classList.add('menu-open');
    const t = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('[aria-current]')?.focus() ?? panel.current?.querySelector<HTMLElement>('a')?.focus(), 60);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      removeEventListener('wheel', stop); removeEventListener('touchmove', stop);
      document.documentElement.classList.remove('menu-open');
    };
  }, [open]);

  const close = () => setOpen(false);
  return (
    <header className="head">
      <a className="head__logo" href="#top" aria-label="Dario Matteucci, inizio pagina">
        {brand.logo ? <img src={brand.logo} alt="" width={brand.logoSize[0]} height={brand.logoSize[1]} /> : brand.initials}
      </a>
      <a className="btn btn--fill head__work" href="#contatti" onClick={close}>Contatti</a>
      <button ref={burger} className="head__burger" type="button" aria-controls="menu" aria-expanded={open}
        aria-label={open ? 'Chiudi il menu' : 'Apri il menu'} onClick={() => setOpen((o) => !o)}>
        <i /><i /><i />
      </button>
      <div className={`menu${open ? ' is-open' : ''}`} ref={panel} id="menu" aria-hidden={!open} inert={!open}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <nav className="menu__nav" aria-label="Sezioni">
          <ol>
            {nav.map((n, i) => (
              <li key={n.href} style={{ ['--i' as string]: i }}>
                <a href={n.href} data-navlink onClick={close}>
                  <b aria-hidden="true">{String(i + 1).padStart(2, '0')}</b><span>{n.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <p className="menu__foot" aria-hidden="true"><span>Napoli · Portfolio</span><span>Esc per chiudere</span></p>
      </div>
    </header>
  );
}
