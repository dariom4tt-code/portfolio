import { forwardRef, type ReactNode } from 'react';
import { SCENES } from './layout';

/**
 * Una scena a tutto schermo. Struttura fissa usata dalla regia:
 *  .scene__inner   → animazione di uscita (transizione verso la scena successiva)
 *  .scene__content → scorrimento interno se il contenuto è più alto dello schermo
 *  [data-enter]    → elementi che entrano dopo il retino
 *  .scene__chap    → etichetta del capitolo, solo sul telefono (scene in flusso), nel tratto in cui la camera vola
 */
export const Scene = forwardRef<HTMLElement, { id: string; label: string; className?: string; children: ReactNode; flush?: boolean }>(
  function Scene({ id, label, className = '', children, flush }, ref) {
    const n = SCENES.findIndex((s) => s.id === id);
    return (
      <section id={id} ref={ref} className={`scene scene--${id} ${className}`} aria-label={label} data-scene={id}>
        {n > 0 && <p className="scene__chap" aria-hidden="true"><b>{String(n).padStart(2, '0')}</b> {SCENES[n].label}</p>}
        <div className="scene__inner">
          <div className={`scene__content${flush ? ' scene__content--flush' : ''}`}>{children}</div>
        </div>
      </section>
    );
  },
);
