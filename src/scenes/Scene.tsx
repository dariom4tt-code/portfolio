import { forwardRef, type ReactNode } from 'react';
import { SCENES } from './layout';

/**
 * Una scena a tutto schermo. Struttura fissa usata dalla regia:
 *  .scene__inner   → animazione di uscita (transizione verso la scena successiva)
 *  .scene__content → scorrimento interno se il contenuto è più alto dello schermo
 *  [data-enter]    → elementi che entrano dopo il retino
 *  .scene__win     → solo sul telefono (scene in flusso): la finestra libera in cima alla scena, dove si vede
 *                    l'oggetto della stanza; può contenere un comando sull'oggetto (win), che resta sulla fascia
 *                    finché la scena è quella corrente
 *  .scene__after   → solo sul telefono: tratto libero dopo il pannello (curriculum: i programmi sul monitor)
 *  over            → livello sopra un oggetto della stanza (Darioflix: lo schermo della TV), fuori dal contenuto che
 *                    scorre ed entra/esce: lo posiziona la scrivania
 */
export const Scene = forwardRef<HTMLElement, { id: string; label: string; className?: string; children: ReactNode; flush?: boolean; win?: ReactNode; after?: boolean; over?: ReactNode }>(
  function Scene({ id, label, className = '', children, flush, win, after, over }, ref) {
    const n = SCENES.findIndex((s) => s.id === id);
    return (
      <section id={id} ref={ref} className={`scene scene--${id} ${className}`} aria-label={label} data-scene={id}>
        {n > 0 && <div className="scene__win">{win}</div>}
        <div className="scene__inner">
          <div className={`scene__content${flush ? ' scene__content--flush' : ''}`}>{children}</div>
        </div>
        {after && <div className="scene__after" aria-hidden="true" />}
        {over}
      </section>
    );
  },
);
