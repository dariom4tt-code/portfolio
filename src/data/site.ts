/*
 * Contenuti del portfolio: unico punto da modificare per testi, immagini e link.
 * Regole: nessun link inventato. Se un dato non è confermato, il campo resta `null`
 * e l'interfaccia non mostra né il pulsante né un messaggio pubblico.
 */

export type Status = 'esperienza' | 'cliente' | 'prototipo' | 'proposta' | 'didattico';
export type Team = 'individuale' | 'coppia' | 'gruppo' | 'idea condivisa';

export interface Shot { src: string; alt: string; w: number; h: number }

export interface Project {
  id: string;              // anchor (#id), già condiviso nei link esistenti
  title: string;
  /** competenza in breve, per l'indice dei progetti sul telefono */
  skill: string;
  year: string;
  kind: string;            // tipo di lavoro (etichetta tecnica)
  context: string;         // dove nasce: ITS, hackathon, cliente…
  team: Team | null;       // null = non confermato
  teamNote: string | null; // es. "gruppo di 6"
  status: Status;
  featured: boolean;       // in evidenza nello scaffale
  cover: string | null;
  /** come stendere l'immagine sulla copertina verticale: 'contain' la mostra intera (default: ritaglio centrale) */
  coverFit?: 'contain';
  idea: string;            // una frase sull'idea
  contribution: string | null; // una frase sul contributo personale; null = da confermare, non mostrata
  delivered: string;       // cosa è stato realizzato (dal progetto)
  goal: string;            // obiettivo dichiarato: proposta, non risultato
  shots: Shot[];
  links: { label: string; url: string }[];
  materials: { label: string; url: string }[];
  note: string | null;
}

export const person = {
  name: 'Dario Matteucci',
  first: 'Dario',
  last: 'Matteucci',
  role: 'Graphic Design e Marketing Digitale',
  city: 'Napoli',
  year: '2026',
  /** descrizione iniziale, in due frasi */
  intro: [
    'Creo identità visive, contenuti social e video.',
    'Ho cinque anni di esperienza nell’e-commerce.',
  ],
  email: 'dariom4tt@gmail.com',
  /** profili esterni: null finché il collegamento non è confermato (bacheca e contatti non mostrano il pulsante) */
  links: { linkedin: 'https://www.linkedin.com/in/dariom4tt/' as string | null, linktree: 'https://linktr.ee/dariom4tt' as string | null },
  portrait: { src: '/img/foto-dm.webp', w: 780, h: 1020, alt: 'Dario Matteucci' },
  coverArt: { src: '/img/foto-cover.png', w: 768, h: 1200 },
};

/** PDF reali. Quando esistono, inserire il percorso (es. '/cv/dario-matteucci-cv.pdf'). */
export const documents = {
  cvPdf: null as string | null,
  portfolioPdf: null as string | null,
};

export const profile = {
  label: 'Identikit',
  title: 'Chi sono',
  /** prima riga: un lavoro concreto, collegato alla sua pagina nel quaderno */
  lead: { text: 'Per ClimbCity ho disegnato il logo e curato i post prima e dopo l’apertura della palestra.', work: 'climbcity', cta: 'Guarda ClimbCity nel quaderno' },
  paragraphs: [
    'Dal 2018 lavoro come grafico freelance. Per Gelavì ho progettato l’identità visiva della gelateria.',
    'Nell’e-commerce ho lavorato tra spedizioni, controllo dei margini e gestione delle vendite su Amazon. Oggi studio marketing, comunicazione e internazionalizzazione delle imprese presso ITS NewtechSi Academy.',
  ],
  path: [
    {
      when: '2022 – 2024', where: 'BS S.r.l.', what: 'Account di marchio su Amazon FBA', type: 'Esperienza lavorativa · settore ricambi auto',
      desc: 'Ho gestito l’account del marchio aziendale su Amazon con logistica FBA. In un catalogo di più categorie seguivo soprattutto i ricambi auto, dalla ricerca di mercato alle foto, alle grafiche e alle parole chiave delle schede prodotto.',
      items: [] as string[],
    },
    {
      when: '2019 – 2022', where: 'Global Dream S.r.l.s.', what: 'Spedizioni multicanale e vendite su Amazon', type: 'Esperienza lavorativa',
      desc: 'Ho coordinato le spedizioni degli ordini provenienti da più canali di vendita. In seguito mi sono concentrato sulle vendite tramite Amazon e sulla logistica FBA.',
      items: [] as string[],
    },
    {
      when: 'Dal 2018', where: 'Freelance', what: 'Grafica, identità visive, video', type: 'Attività autonoma', desc: null as string | null,
      items: ['Identità visive, social e video per clienti reali: gelateria, palestra di arrampicata, DJ'],
    },
    {
      when: 'In corso', where: 'ITS NewtechSi Academy', what: 'Marketing, comunicazione e internazionalizzazione', type: 'Formazione', desc: null as string | null,
      items: ['Project work individuali e di gruppo: casi didattici e simulazioni'],
    },
  ],
};

/**
 * Pagine del lettore del quaderno (telefono): una alla volta, solo materiali disponibili.
 * shot: indice dell'immagine del lavoro; palette: i colori del logo; senza shot né palette, solo testo.
 */
export interface NbSheet { title: string; text: string; shot?: number; palette?: true }

/** Colori campionati dai file dei loghi (non inventati). */
export const notebook: {
  id: string; title: string; client: string; idea: string; contribution: string;
  colors: { hex: string; name: string }[]; shots: Shot[]; sheets: NbSheet[];
}[] = [
  {
    id: 'climbcity', title: 'ClimbCity', client: 'Cliente · palestra di arrampicata a Nola',
    idea: 'Brand e social per la prima palestra di arrampicata indoor della città. «La tua sfida è già in città.»',
    contribution: 'Logo, identità e social di lancio.',
    colors: [{ hex: '#FC7C0F', name: 'Arancio' }, { hex: '#FFFFFF', name: 'Bianco' }],
    shots: [
      { src: '/img/p/cc-logo.jpg', alt: 'Logo ClimbCity', w: 800, h: 1000 },
      { src: '/img/p/cc-pre-20.jpg', alt: 'Post social ClimbCity prima del lancio', w: 400, h: 500 },
      { src: '/img/p/cc-post-2.jpg', alt: 'Post social ClimbCity dopo il lancio', w: 400, h: 500 },
    ],
    sheets: [
      { title: 'Il logo', text: 'Due C che disegnano la montagna.', shot: 0 },
      { title: 'Countdown di apertura', text: 'I post prima dell’apertura della palestra.', shot: 1 },
      { title: 'Dopo il lancio', text: 'I post dopo l’apertura.', shot: 2 },
    ],
  },
  {
    id: 'gelavi', title: 'Gelavì', client: 'Cliente · gelateria',
    idea: "Un'identità visiva che racconta l'anima artigianale della gelateria: eleganza e genuinità.",
    contribution: 'Logo e identità visiva.',
    colors: [{ hex: '#D2A779', name: 'Sabbia' }, { hex: '#F27E81', name: 'Rosa' }, { hex: '#FFFFFF', name: 'Bianco' }],
    shots: [{ src: '/img/p/gelavi-logo.jpg', alt: 'Logo Gelavì', w: 1000, h: 866 }],
    sheets: [
      { title: 'Il logo', text: 'Logo e identità visiva della gelateria.', shot: 0 },
      { title: 'Obiettivo', text: "Raccontare l'anima artigianale della gelateria: eleganza e genuinità." },
      { title: 'Palette', text: 'I colori del logo.', palette: true },
    ],
  },
];

export const videos = [
  {
    id: 'forma-colore', title: 'Forma & Colore', subtitle: 'Backstage di uno shooting',
    poster: { src: '/img/p/vhs-backstage.jpg', alt: 'Fotogramma del backstage del servizio «Forma e Colore»', w: 814, h: 458 },
    youtubeId: 'ZmxdjST2TAc',
    url: 'https://www.youtube.com/watch?v=ZmxdjST2TAc',
    role: null as string | null, // da confermare con i materiali
  },
];

export const projects: Project[] = [
  {
    id: 'viva', skill: 'Prototipo web e IA', title: 'VIVA Frame', year: '2026', kind: 'Prototipo web', context: 'Project work ITS',
    team: 'idea condivisa', teamNote: 'ideato in due', status: 'prototipo', featured: true,
    cover: '/img/viva-stanza-foto.webp',
    idea: 'Vera e Ivo, due assistenti 3D da usare nel browser, in una stanza virtuale.',
    contribution: "Ho sviluppato il sito e implementato l'assistente.",
    delivered: 'Prototipo web funzionante con scelta del personaggio, chat, voce e gesti; piano di marketing con 7P e budget ipotetico.',
    goal: '5.000 visite, 1.000 demo avviate e 100 abbonati Plus in 12 mesi. Ipotesi, non risultati.',
    shots: [
      { src: '/img/p/viva-03.jpg', alt: 'Prototipo web: homepage', w: 1100, h: 618 },
      { src: '/img/viva-stanza-foto.webp', alt: 'La stanza fotografica con il personaggio 3D', w: 1400, h: 788 },
      { src: '/img/viva-stanza-3d.webp', alt: 'La stanza 3D', w: 1400, h: 788 },
    ],
    links: [{ label: 'Prova VIVA Frame', url: 'https://vivaframe.dariom4tt.workers.dev/' }],
    materials: [{ label: 'Presentazione su Canva', url: 'https://www.canva.com/d/YTM87ApVPXn3fq2' }],
    note: 'I personaggi e i visual di presentazione sono generati con IA.',
  },
  {
    id: 'casa-vico', skill: 'Identità e piano social', title: 'Casa Vico', year: '2027', kind: 'Digital marketing', context: 'Progetto ITS',
    team: 'individuale', teamNote: 'lavoro individuale', status: 'didattico', featured: true,
    cover: '/img/p/cv-11.jpg',
    idea: 'Un B&B di quattro camere a Napoli: dalla Storia Instagram alla camera La Corte, fino alla verifica della disponibilità.',
    contribution: 'Posizionamento, tono di voce, piano editoriale, landing del weekend e prototipo del sito in cinque lingue.',
    delivered: 'Posizionamento e tono di voce, profilo Instagram, piano editoriale 15–21 gennaio 2027 (Reel, carosello, Storia con link tracciato), landing del weekend, prototipo del sito in cinque lingue.',
    goal: 'Entro 45 giorni 4 persone su 5 trovano camera, totale e cancellazione da telefono; entro 6 mesi +15 punti di notti prenotate direttamente. Caso didattico: nessun risultato osservato.',
    shots: [
      { src: '/img/p/cv-22.jpg', alt: 'La Storia: offerta weekend con «Verifica disponibilità»', w: 1100, h: 619 },
      { src: '/img/p/cv-23.jpg', alt: 'La pagina della camera La Corte', w: 1100, h: 619 },
      { src: '/img/p/cv-21.jpg', alt: 'Il carosello «Un sabato a Napoli»', w: 1100, h: 619 },
    ],
    links: [],
    materials: [{ label: 'Presentazione su Canva', url: 'https://www.canva.com/d/eYfro0nElHgMI6Z' }],
    note: 'Prototipo privato: tariffe illustrative, prenotazione simulata.',
  },
  {
    id: 'puok', skill: 'Strategia per Madrid', title: 'PUOK oltre Napoli', year: '2026', kind: 'Internazionalizzazione', context: 'Project work ITS',
    team: null, teamNote: null, status: 'proposta', featured: true,
    cover: '/img/p/puok-01.jpg', coverFit: 'contain',
    idea: 'Proposta di ingresso a Madrid per un marchio napoletano di panini.',
    contribution: null,
    delivered: 'Confronto Spagna, Francia, Germania con punteggio pesato (Spagna 86/100), test con roulotte per sei settimane, menu 4+4, carosello di lancio, budget a fasi.',
    goal: 'Proposta: test di sei settimane da 33.000 €; apertura solo con 1.500 acquisti e 20% di ritorni. Scenari e immagini simulati con IA: nessun accordo reale con PUOK.',
    shots: [
      { src: '/img/p/puok-01.jpg', alt: 'Copertina', w: 1100, h: 619 },
      { src: '/img/p/puok-05.jpg', alt: 'PUOK on the road: sei settimane di test', w: 1100, h: 619 },
      { src: '/img/p/puok-08.jpg', alt: 'Il lancio a Madrid: concept grafico', w: 1100, h: 619 },
    ],
    links: [],
    materials: [{ label: 'Presentazione su Canva', url: 'https://www.canva.com/d/1tsD6oi7b2L9QgF' }],
    note: 'Dati, calendario e budget sono ipotesi didattiche.',
  },
  {
    id: 'aegis', skill: 'Identità e packaging', title: 'AEGIS', year: '2026', kind: 'Identità e prodotto', context: 'Progetto ITS',
    team: 'gruppo', teamNote: 'gruppo di 6', status: 'proposta', featured: false,
    cover: '/img/p/aegis-logo.jpg',
    idea: 'Gioielli smart per la sicurezza personale e un\'app per controllarli.',
    contribution: null,
    delivered: "Logo e identità del marchio (farfalla, scudo, lancia di Atena), packaging premium, prototipo web dell'app e campagna interattiva con QR su cartelloni (proposta).",
    goal: 'Lancio app con campagna nel Q3–Q4 2026, poi monitoraggio e investimento nel 2027–2028. Nessun risultato osservato.',
    shots: [
      { src: '/img/p/aegis-19.jpg', alt: 'Logo AEGIS e significato dei simboli', w: 1100, h: 619 },
      { src: '/img/p/aegis-17.jpg', alt: 'La campagna di marketing', w: 1100, h: 619 },
      { src: '/img/p/aegis-11.jpg', alt: 'Packaging', w: 1100, h: 619 },
    ],
    links: [],
    materials: [{ label: 'Presentazione su Canva', url: 'https://www.canva.com/d/3nxxiA3jHdUXFgo' }],
    note: null,
  },
  {
    id: 'kpart', skill: 'Concept e pitch per Würth', title: 'K-PART', year: '2026', kind: 'Hackathon', context: 'Hackathon IMPACT per Würth',
    team: 'gruppo', teamNote: 'gruppo di 8', status: 'proposta', featured: false,
    cover: null,
    idea: 'Un magazzino automatico con IA per le squadre di manutenzione: il pezzo che manca arriva prima del fermo linea.',
    contribution: null,
    delivered: "Concept: avviso anticipato dell'IA, un solo vassoio di ritiro, demo interattiva con dati simulati e pitch di 7 pagine.",
    goal: 'Test sul nastro N-04: falsi allarmi, tempo di ritiro, percentuale di kit completi. Nessun risultato osservato.',
    shots: [],
    links: [],
    materials: [{ label: 'Presentazione su Canva', url: 'https://www.canva.com/d/srnObalFgbMIgNl' }],
    note: "Immagini non pubblicate: le slide mostrano il marchio dell'azienda committente.",
  },
  {
    id: 'origini', skill: 'Brand premium e reel', title: 'Origini', year: '2026', kind: 'Grafica e marketing', context: 'Progetto ITS',
    team: 'coppia', teamNote: 'lavoro di coppia', status: 'proposta', featured: false,
    cover: '/img/p/orig-01.jpg',
    idea: 'Pasta premium di un pastificio: la tradizione, nelle tue mani.',
    contribution: null,
    delivered: 'Target e profili ipotetici, posizionamento, reel da 25 secondi, linea di cofanetti, shopper, piano su tre canali, budget e KPI.',
    goal: '900 pacchi in 8 settimane in sei negozi, +15 punti di percezione premium. Obiettivi stimati, non risultati.',
    shots: [
      { src: '/img/p/orig-01.jpg', alt: 'Copertina e pack di concept', w: 1100, h: 619 },
      { src: '/img/p/orig-05.jpg', alt: 'Reel da 25 secondi: storyboard', w: 1100, h: 619 },
      { src: '/img/p/orig-07.jpg', alt: 'Cofanetto «Pasta e patate» (rendering di concept)', w: 1100, h: 619 },
    ],
    links: [],
    materials: [{ label: 'Presentazione su Canva', url: 'https://www.canva.com/d/9K5fpdeZepNs7xv' }],
    note: 'Visual e rendering di concept; prezzi e materiali da validare, come dichiarato nel progetto.',
  },
  {
    id: 'vesu', skill: 'Piano social e marketing', title: 'Vesù Hostel', year: '2027', kind: 'Piano social', context: 'Project work ITS',
    team: 'gruppo', teamNote: 'gruppo di 3', status: 'proposta', featured: false,
    cover: '/img/p/vesu-01.jpg',
    idea: 'Piano social e marketing per un ostello di 72 posti vicino alla Stazione Centrale di Napoli.',
    contribution: null,
    delivered: 'Piano social su quattro canali, calendario editoriale, rubriche fisse, KPI e budget marketing.',
    goal: "1.500 iscritti alla newsletter prima dell'apertura; 30% di prenotazioni dirette entro marzo 2028. Nessun risultato osservato.",
    shots: [
      { src: '/img/p/vesu-13.jpg', alt: 'Piano social: canali e budget', w: 1100, h: 619 },
      { src: '/img/p/vesu-14.jpg', alt: 'Calendario editoriale', w: 1100, h: 619 },
    ],
    links: [],
    materials: [{ label: 'Presentazione su Canva', url: 'https://www.canva.com/d/zho4C-_Ii5Du6ha' }],
    note: null,
  },
];

export const statusLabel: Record<Status, string> = {
  esperienza: 'Esperienza professionale',
  cliente: 'Lavoro per cliente',
  prototipo: 'Prototipo funzionante',
  proposta: 'Proposta · obiettivi non verificati',
  didattico: 'Caso didattico · nessun risultato osservato',
};

/** "I miei complici digitali": programmi per attività, ognuno con l'uso principale */
export interface Tool { name: string; use: string }
export const tools: { group: string; items: Tool[] }[] = [
  { group: 'Grafica e identità', items: [
    { name: 'Illustrator', use: 'loghi' }, { name: 'Photoshop', use: 'foto e grafiche' }, { name: 'InDesign', use: 'impaginati' },
    { name: 'Figma', use: 'prototipi' }, { name: 'Canva', use: 'post e presentazioni' },
  ] },
  { group: 'Video', items: [{ name: 'Premiere Pro', use: 'montaggio' }, { name: 'After Effects', use: 'animazioni' }, { name: 'CapCut', use: 'video social' }] },
  { group: 'Social', items: [
    { name: 'Meta Business Suite', use: 'pubblicazione' }, { name: 'Instagram', use: 'canale' }, { name: 'Facebook', use: 'canale' },
    { name: 'TikTok', use: 'canale' }, { name: 'LinkedIn', use: 'canale' }, { name: 'YouTube', use: 'canale' },
  ] },
  { group: 'E-commerce e dati', items: [{ name: 'Amazon Seller Central', use: 'schede prodotto' }, { name: 'Excel', use: 'margini' }] },
  { group: 'Intelligenza artificiale', items: [{ name: 'ChatGPT', use: 'ricerca e bozze' }, { name: 'Claude', use: 'ricerca e bozze' }, { name: 'Gemini', use: 'ricerca e bozze' }] },
];

export const cv = {
  education: [
    { when: 'In corso', what: 'ITS NewtechSi Academy, marketing, comunicazione e internazionalizzazione delle imprese' },
    { when: '12/11/2025', what: 'Grafico pubblicitario, ILAS · qualifica regionale EQF 4' },
    { when: '2025', what: 'Content Creator, 240 ore · Noesi Evolution, finanziato da Forma.Temp' },
    { when: '2024–25', what: 'EIPASS 7 Moduli, Certipass' },
    { when: '2005', what: 'Diploma di Ragioneria, 93/100' },
  ],
  languages: 'Inglese e spagnolo: buono.',
};

export const nav = [
  { href: '#profilo', label: 'Chi sono' },
  { href: '#quaderno', label: 'Lavori grafici' },
  { href: '#video', label: 'Video' },
  { href: '#progetti', label: 'Progetti' },
  { href: '#cv', label: 'CV' },
  { href: '#contatti', label: 'Contatti' },
];
