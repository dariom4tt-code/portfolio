import { useEffect, useRef, useState } from 'react';
import { nav } from '../data/site';

export function Header() {
  const [open, setOpen] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); burger.current?.focus(); } };
    const onResize = () => { if (innerWidth > 820) setOpen(false); };
    document.addEventListener('keydown', onKey);
    addEventListener('resize', onResize);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); removeEventListener('resize', onResize); document.body.style.overflow = ''; };
  }, [open]);

  return (
    <header className="head">
      <a className="head__logo" href="#top" aria-label="Dario Matteucci, inizio pagina">DM</a>
      <nav className={`head__nav${open ? ' is-open' : ''}`} id="menu" aria-label="Sezioni">
        <ul>
          {nav.map((n) => <li key={n.href}><a href={n.href} data-navlink onClick={() => setOpen(false)}>{n.label}</a></li>)}
        </ul>
      </nav>
      <a className="btn btn--fill head__work" href="#progetti">Vedi i lavori</a>
      {/* telefono: le due azioni sui lavori sono nella prima schermata; in testata resta il contatto */}
      <a className="btn btn--fill head__work head__work--m" href="#contatti">Contatti</a>
      <button ref={burger} className="head__burger" type="button" aria-controls="menu" aria-expanded={open}
        aria-label={open ? 'Chiudi il menu' : 'Apri il menu'} onClick={() => setOpen((o) => !o)}>
        <i /><i /><i />
      </button>
    </header>
  );
}
