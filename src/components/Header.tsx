import { useEffect, useRef, useState } from 'react';
import { nav } from '../data/site';
import { variantB } from '../lib/variant';

/** variante di anteprima: su desktop "Lavori" raccoglie Lavori grafici e Video */
const GROUP = new Set(['#quaderno', '#video']);

export function Header() {
  const [open, setOpen] = useState(false);
  const [works, setWorks] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const group = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); burger.current?.focus(); } };
    const onResize = () => { if (innerWidth > 820) setOpen(false); };
    document.addEventListener('keydown', onKey);
    addEventListener('resize', onResize);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); removeEventListener('resize', onResize); document.body.style.overflow = ''; };
  }, [open]);

  // menu "Lavori" (variante): si chiude con Escape, con un clic fuori o quando il focus esce
  useEffect(() => {
    if (!works) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setWorks(false); group.current?.querySelector('button')?.focus(); } };
    const onDown = (e: PointerEvent) => { if (!group.current?.contains(e.target as Node)) setWorks(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [works]);

  const close = () => { setOpen(false); setWorks(false); };
  return (
    <header className="head">
      <a className="head__logo" href="#top" aria-label="Dario Matteucci, inizio pagina">DM</a>
      <nav className={`head__nav${open ? ' is-open' : ''}`} id="menu" aria-label="Sezioni">
        <ul>
          {variantB && (
            <li className="head__group" ref={group} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setWorks(false); }}>
              <button type="button" className="head__groupbtn" aria-expanded={works} aria-controls="menu-lavori" onClick={() => setWorks((w) => !w)}>
                Lavori <span aria-hidden="true">▾</span>
              </button>
              <ul id="menu-lavori" className="head__sub" hidden={!works}>
                {nav.filter((n) => GROUP.has(n.href)).map((n) => <li key={n.href}><a href={n.href} onClick={close}>{n.label}</a></li>)}
              </ul>
            </li>
          )}
          {nav.map((n) => (
            <li key={n.href} data-group={variantB && GROUP.has(n.href) ? '' : undefined} data-contact={n.href === '#contatti' ? '' : undefined}>
              <a href={n.href} data-navlink onClick={close}>{n.label}</a>
            </li>
          ))}
        </ul>
      </nav>
      {!variantB && <a className="btn btn--fill head__work" href="#progetti">Vedi i lavori</a>}
      {/* telefono: le due azioni sui lavori sono nella prima schermata; in testata resta il contatto */}
      <a className="btn btn--fill head__work head__work--m" href="#contatti">Contatti</a>
      <button ref={burger} className="head__burger" type="button" aria-controls="menu" aria-expanded={open}
        aria-label={open ? 'Chiudi il menu' : 'Apri il menu'} onClick={() => setOpen((o) => !o)}>
        <i /><i /><i />
      </button>
    </header>
  );
}
