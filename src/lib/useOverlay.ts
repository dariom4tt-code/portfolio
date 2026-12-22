import { useEffect, useRef } from 'react';
import { openOverlay, closeOverlay } from '../scenes/nav';

/**
 * Finestra modale (<dialog>) sopra la pagina: lettore del quaderno, video, bacheca.
 * Aprendo: focus dentro la finestra, pagina ferma (niente scorrimento dietro), una voce nella cronologia.
 * Chiudendo (pulsante, Escape, Indietro, tocco fuori): la pagina torna esattamente dov'era e il focus
 * torna al comando che l'ha aperta.
 */
/**
 * onEscape: se restituisce true, Escape è stato gestito dentro la finestra (es. chiude l'ingrandimento) e la finestra resta.
 * onClosed: dopo la chiusura, quando la pagina è già tornata al suo posto (l'evento close arriva dopo, non subito).
 */
export function useOverlay(open: boolean, setOpen: (v: boolean) => void, opts?: { onEscape?: () => boolean; onClosed?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cb = useRef(opts);
  cb.current = opts;
  const opener = useRef<HTMLElement | null>(null);
  const y = useRef(0);
  const set = useRef(setOpen);
  set.current = setOpen;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      const a = document.activeElement as HTMLElement | null;
      opener.current = a && a !== document.body ? a : null;
      y.current = scrollY;
      d.showModal();
      document.documentElement.classList.add('is-locked');
      openOverlay(() => set.current(false));
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onClose = () => {
      closeOverlay();
      document.documentElement.classList.remove('is-locked');
      if (Math.abs(scrollY - y.current) > 1) window.scrollTo({ top: y.current, behavior: 'instant' as ScrollBehavior });
      const o = opener.current;
      if (o && document.contains(o)) o.focus({ preventScroll: true });
      set.current(false);
      // al fotogramma dopo: nello stesso istante la pagina sta ancora tornando al suo posto
      const after = cb.current?.onClosed;
      if (after) requestAnimationFrame(() => after());
    };
    // Escape: chiude passando dallo stato, come il pulsante
    const onCancel = (e: Event) => { e.preventDefault(); if (cb.current?.onEscape?.()) return; set.current(false); };
    // tocco sullo sfondo, fuori dal contenuto
    const onClick = (e: MouseEvent) => { if (e.target === d) set.current(false); };
    d.addEventListener('close', onClose);
    d.addEventListener('cancel', onCancel);
    d.addEventListener('click', onClick);
    return () => { d.removeEventListener('close', onClose); d.removeEventListener('cancel', onCancel); d.removeEventListener('click', onClick); };
  }, []);

  return ref;
}
