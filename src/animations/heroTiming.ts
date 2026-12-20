/**
 * Tempi dell'apertura (unità della timeline GSAP della prima scena, scrubbata sul suo tratto di scroll).
 * Condivisi con la scrivania 3D: il muro esplode quando il disco comincia a girare,
 * la custodia esplode subito dopo, così i frammenti volano insieme.
 */
export const HERO_T = {
  open: 3,      // l'anta comincia ad aprirsi
  hold: 5.5,    // custodia aperta: indice cliccabile
  spin: 6.9,    // il disco comincia a girare → il muro esplode
  burst: 7.2,   // un attimo dopo esplode la custodia
  end: 8.6,     // fine della prima scena
};
/** posizione nel tratto della prima scena (0 → 1) */
export const heroP = (t: number) => t / HERO_T.end;
