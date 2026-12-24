/*
 * Approfondimenti a schermo intero ("Scopri il caso"). Il testo di ogni caso è in src/content/cases/<id>.md e si
 * carica solo all'apertura (CaseStudy.tsx); qui restano i dati leggeri: tema, copertina, immagini e azioni.
 * Per aggiungere un caso (es. VivaFrame, Casa Vico): un file .md con la stessa struttura e una voce qui sotto.
 *
 * media: dopo quale sezione (numero "01"…, o titolo per le sezioni senza numero) compaiono le immagini.
 * Oggi: immagine singola e serie di immagini affiancate (sfogliabile sul telefono). Il tipo è pensato per
 * aggiungere in seguito immagini a tutta larghezza, testo e immagine affiancati, confronti prima/dopo,
 * infografiche, numeri e KPI, video e slide ingrandibili, senza toccare il testo.
 *
 * actions: l'azione di ogni pulsante **[ DICITURA ]** del testo. 'close' torna ai progetti; un indirizzo apre la
 * risorsa in una nuova scheda; null nasconde il pulsante (risorsa non ancora disponibile ai visitatori).
 */
export interface CaseImage { src: string; alt: string; w: number; h: number }
export type CaseMedia =
  | { k: 'image'; img: CaseImage }
  | { k: 'row'; label: string; items: CaseImage[] };
export interface CaseMeta {
  id: string;
  /** palette dell'approfondimento (styles/case.css) */
  theme: 'reflecto' | 'puok';
  cover: CaseImage;
  media: Record<string, CaseMedia[]>;
  actions: Record<string, 'close' | string | null>;
}

const R = '/img/darioflix/reflecto/v3/';
const P = '/img/darioflix/puok/';

export const cases: Record<string, CaseMeta> = {
  reflecto: {
    id: 'reflecto', theme: 'reflecto',
    cover: { src: `${R}copertina.webp`, alt: 'Reflecto: lo specchio da parete a figura intera, con il marchio', w: 1920, h: 1080 },
    media: {
      '01': [{ k: 'image', img: { src: `${R}base.webp`, alt: 'Una persona davanti allo specchio Reflecto, che mostra i capi del guardaroba', w: 1672, h: 941 } }],
      '04': [{
        k: 'row', label: 'Prova virtuale: tre abbinamenti sul riflesso',
        items: [
          { src: `${R}sport.webp`, alt: 'Prova virtuale: look sportivo sul riflesso', w: 1672, h: 941 },
          { src: `${R}ufficio.webp`, alt: 'Prova virtuale: look da ufficio sul riflesso', w: 1672, h: 941 },
          { src: `${R}sera.webp`, alt: 'Prova virtuale: look da sera sul riflesso', w: 1672, h: 941 },
        ],
      }],
    },
    actions: {
      // nessun collegamento pubblico di visualizzazione disponibile: il pulsante resta nascosto
      'SFOGLIA LA PRESENTAZIONE ↗': null,
      '← TORNA AI PROGETTI': 'close',
    },
  },
  puok: {
    id: 'puok', theme: 'puok',
    cover: { src: `${P}cover.webp`, alt: 'PUOK oltre Napoli: il food truck PUOK in una piazza di Madrid', w: 1920, h: 1080 },
    media: {
      '03': [{ k: 'image', img: { src: '/img/p/puok-05.jpg', alt: 'PUOK on the road: sei settimane di test con il food truck', w: 1100, h: 619 } }],
      '04': [{
        k: 'row', label: 'Le quattro nuove proposte per Madrid',
        items: [
          { src: `${P}tortilla.webp`, alt: 'La tortilla de la abuela', w: 600, h: 750 },
          { src: `${P}chorizo.webp`, alt: 'La casa de chorizo', w: 600, h: 750 },
          { src: `${P}jamon.webp`, alt: 'Señor Jamón', w: 600, h: 750 },
          { src: `${P}calamares.webp`, alt: 'Calamares galácticos', w: 600, h: 750 },
        ],
      }],
      '05': [{ k: 'image', img: { src: '/img/p/puok-08.jpg', alt: 'Il lancio a Madrid: concept grafico «Nápoles se encuentra con España»', w: 1100, h: 619 } }],
    },
    actions: {
      'SFOGLIA LA PRESENTAZIONE ↗': 'https://www.canva.com/d/1tsD6oi7b2L9QgF',
      // la tesina non è tra i documenti del sito: il pulsante resta nascosto
      'LEGGI LA TESINA ↗': null,
      '← TORNA AI PROGETTI': 'close',
    },
  },
};
export const hasCase = (id: string | null | undefined) => !!id && id in cases;
