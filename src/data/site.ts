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
  /** il ruolo nell'apertura, su due righe ("Marketing Digitale" non si spezza) */
  roleLines: ['Graphic Design e', 'Marketing Digitale'],
  city: 'Napoli',
  /** descrizione dell'apertura (testo approvato, Fase 1.5): **…** = enfasi */
  intro: 'Unisco **creatività, strategia e tecnologia** per dare forma alle idee e comunicarle in modo efficace.',
  email: 'dariom4tt@gmail.com',
  /** profili esterni: null finché il collegamento non è confermato (bacheca e contatti non mostrano il pulsante) */
  links: { linkedin: 'https://www.linkedin.com/in/dariom4tt/' as string | null, linktree: 'https://linktr.ee/dariom4tt' as string | null },
  portrait: { src: '/img/foto-dm.webp', w: 780, h: 1020, alt: 'Dario Matteucci' },
  coverArt: { src: '/img/foto-cover.png', w: 768, h: 1200 },
};

/**
 * Edizione del portfolio: indicazione editoriale, mostrata una sola volta (dorso della custodia DVD).
 * È indipendente dalle date reali e dagli anni dei lavori: non usarla per date di progetti, corsi o esperienze.
 */
export const EDITION = 'Edizione 2027';

/** PDF reali. Quando esistono, inserire il percorso (es. '/cv/dario-matteucci-cv.pdf'). */
export const documents = {
  cvPdf: null as string | null,
  portfolioPdf: null as string | null,
};

/**
 * Chi sono (testo approvato, Fase 1.5): Dario parla in prima persona. **…** = enfasi.
 * La voce dell'investigatore compare solo nei documenti della scena (dossier).
 */
export const profile = {
  label: 'Identikit',
  title: 'Chi sono',
  paragraphs: [
    'Dietro ogni mio progetto c’è una domanda. **Come posso raccontare questa idea nel modo più efficace?**',
    'Sono **Dario Matteucci**, grafico pubblicitario, nato a Napoli. Mi occupo di identità visive, contenuti digitali, marketing e produzione video.',
    'La grafica mi ha insegnato a **comunicare attraverso le immagini**, a dare forma alle idee e a scegliere gli elementi giusti per trasmettere un messaggio.',
    '**Cinque anni di esperienza nell’e-commerce**, durante i quali ho curato anche la comunicazione visiva dei prodotti, mi hanno insegnato a guardare oltre l’immagine, a leggere i dati e a comprendere cosa influenza le scelte delle persone.',
    'Oggi approfondisco il **marketing e l’internazionalizzazione delle imprese** presso ITS NewtechSi Academy, mentre continuo a sperimentare con l’intelligenza artificiale e le nuove tecnologie.',
    'Mi piace osservare, fare domande, trovare collegamenti e sperimentare soluzioni. È così che lavoro ed è anche il motivo per cui continuo a imparare.',
  ],
  /** chiusura in verde, nel carattere dei titoli */
  motto: 'Osservo, analizzo, progetto.',
  /** firma discreta in calce al foglio */
  signature: 'Dario',
};

/** Fascicolo sulla scrivania (Fase 1.5): la voce dell'investigatore. Nessuna età, cronologia o progetto. */
export const dossier = {
  caseNo: '004',
  left: { caseLabel: 'CASO N. 004', stamp: 'TOP SECRET', note: 'Napoli, centro storico' },
  title: 'DOSSIER PERSONALE — 004',
  fields: [
    ['Nome', 'Dario'], ['Cognome', 'Matteucci'], ['Alias', 'dariom4tt'], ['Luogo di nascita', 'Napoli'],
    ['Ultimo avvistamento', 'Napoli, centro storico'], ['Capelli', 'Neri'], ['Occhi', 'Castani'],
  ] as [string, string][],
  marks: { title: 'SEGNI PARTICOLARI', text: 'Indossa spesso occhiali da sole, anche quando non ce n’è davvero bisogno.' },
  skills: { title: 'COMPETENZE RILEVATE', items: ['Pensiero creativo', 'Problem solving', 'Capacità di analisi', 'Curiosità', 'Attenzione ai dettagli'] },
  notes: { title: 'NOTE DELL’INVESTIGATORE', text: 'Il soggetto sembra essere responsabile della creazione di diverse identità visive. Mostra una particolare predisposizione a individuare collegamenti tra elementi apparentemente distanti.' },
  quote: { title: 'CITAZIONE PREFERITA', text: '«La creatività è il modo più intelligente per risolvere un problema.»' },
  /** foto al bar, sovrapposta al ritratto (bianco e nero) */
  bar: { src: '/img/dario-bar.webp', w: 1536, h: 1024 },
};

/**
 * Pagine del lettore del quaderno (telefono): una alla volta, solo materiali disponibili.
 * shot: indice dell'immagine del lavoro; palette: i colori del logo; senza shot né palette, solo testo.
 */
export interface NbSheet { title: string; text: string; shot?: number; palette?: true }

/** Colori campionati dai file dei loghi (non inventati). */
export const notebook: {
  id: string; title: string; client: string; idea: string; contribution: string;
  /** didascalia unica sotto il quaderno */
  caption: string;
  colors: { hex: string; name: string }[]; shots: Shot[]; sheets: NbSheet[];
}[] = [
  {
    id: 'climbcity', title: 'ClimbCity', client: 'Cliente · palestra di arrampicata a Nola',
    idea: 'Brand e social per la prima palestra di arrampicata indoor della città. «La tua sfida è già in città.»',
    contribution: 'Logo, identità e social di lancio.',
    caption: 'Identità visiva e lancio sui social',
    colors: [{ hex: '#FC7C0F', name: 'Arancio' }, { hex: '#FFFFFF', name: 'Bianco' }],
    shots: [
      { src: '/img/p/cc-logo.jpg', alt: 'Logo ClimbCity', w: 800, h: 1000 },
      { src: '/img/p/cc-pre-20.jpg', alt: 'Post social ClimbCity prima del lancio', w: 400, h: 500 },
      { src: '/img/p/cc-post-2.jpg', alt: 'Post social ClimbCity dopo il lancio', w: 400, h: 500 },
    ],
    sheets: [
      { title: 'Il logo', text: 'Il marchio nasce dalle due C del nome, che insieme disegnano la montagna.', shot: 0 },
      { title: 'Prima dell’apertura', text: 'Ho preparato i post di attesa per l’apertura della palestra.', shot: 1 },
      { title: 'Dopo il lancio', text: 'Ho continuato con i contenuti dopo l’apertura.', shot: 2 },
    ],
  },
  {
    id: 'gelavi', title: 'Gelavì', client: 'Cliente · gelateria',
    idea: "Un'identità visiva che racconta l'anima artigianale della gelateria: eleganza e genuinità.",
    contribution: 'Logo e identità visiva.',
    caption: 'Logo e identità per una gelateria artigianale',
    colors: [{ hex: '#D2A779', name: 'Sabbia' }, { hex: '#F27E81', name: 'Rosa' }, { hex: '#FFFFFF', name: 'Bianco' }],
    shots: [{ src: '/img/p/gelavi-logo.jpg', alt: 'Logo Gelavì', w: 1000, h: 866 }],
    sheets: [
      { title: 'Il logo', text: 'Ho disegnato il logo e l’identità visiva della gelateria.', shot: 0 },
      { title: 'Obiettivo', text: 'L’identità doveva raccontare l’anima artigianale della gelateria: eleganza e genuinità.' },
      { title: 'Palette', text: 'I colori del logo.', palette: true },
    ],
  },
  {
    // testi dalla presentazione del portfolio di Dario (Canva, pp. 14–15); immagini dal progetto CARLYNO ID. (pp. 1, 4, 5).
    // I post sono proposte per l'artista, pubblicate solo in parte: non presentarli come usciti.
    id: 'carlyno', title: 'Carlyno', client: 'Cliente · DJ',
    idea: 'Rinnovare l’identità visiva di un DJ nato dalla scena hip-hop, che oggi porta il suo sound anche in eventi più ampi e commerciali.',
    contribution: 'Logo, identità visiva e proposte social.',
    caption: 'Identità visiva e proposte social per un DJ',
    colors: [{ hex: '#000000', name: 'Nero' }, { hex: '#FFFFFF', name: 'Bianco' }, { hex: '#9D0709', name: 'Rosso' }],
    shots: [
      { src: '/img/p/carlyno-logo.jpg', alt: 'Logo Carlyno sulla foto del DJ, con il motto «From the street to the beat»', w: 800, h: 1000 },
      // due post consecutivi uniti in un'immagine: l'onda sonora passa dall'uno all'altro senza interruzioni
      { src: '/img/p/carlyno-post-coppia.jpg', alt: 'Due proposte social consecutive per Carlyno: l’onda sonora continua da un post all’altro', w: 1600, h: 1000 },
    ],
    sheets: [
      { title: 'Il logo', text: 'Il logo racconta il percorso dalle origini urban all’energia del palco: forme spigolose e irregolari al posto delle curve morbide del marchio precedente.', shot: 0 },
      { title: 'Colori e lettering', text: 'Nero, bianco e rosso per l’impatto e il contrasto. Il lettering richiama la spontaneità dei graffiti, con una linea pulita e leggibile.', palette: true },
      { title: 'Proposte social', text: 'Due proposte consecutive per il feed: l’onda sonora passa da un post all’altro.', shot: 1 },
    ],
  },
];

export const videos = [
  {
    id: 'forma-colore', title: 'Forma & Colore', subtitle: 'Backstage',
    /** titolo locale del video (su YouTube il titolo è diverso) */
    fullTitle: 'Forma & Colore · Backstage dello shooting',
    text: 'Ho seguito il team durante lo shooting annuale del salone. Ho realizzato il video in autonomia, dalla scelta delle inquadrature al montaggio finale.',
    poster: { src: '/img/p/vhs-backstage.jpg', alt: 'Fotogramma del backstage del servizio «Forma e Colore»', w: 814, h: 458 },
    youtubeId: 'ZmxdjST2TAc',
    url: 'https://www.youtube.com/watch?v=ZmxdjST2TAc',
    /** credito: solo video (la direzione dello shooting fotografico e la musica non sono di Dario) */
    role: 'Regia, riprese e montaggio di Dario Matteucci' as string | null,
  },
];

export const projects: Project[] = [
  {
    id: 'viva', skill: 'Prototipo web con assistente IA', title: 'VIVA Frame', year: '2026', kind: 'Prototipo web', context: 'Project work ITS',
    team: 'idea condivisa', teamNote: 'ideato in due', status: 'prototipo', featured: true,
    cover: '/img/viva-stanza-foto.webp',
    idea: 'Vera e Ivo, due assistenti 3D da usare nel browser, in una stanza virtuale.',
    contribution: 'Abbiamo ideato VIVA Frame in due. Ho sviluppato il sito e implementato l’assistente virtuale.',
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
    id: 'casa-vico', skill: 'Rebranding e piano editoriale', title: 'Casa Vico', year: '2027', kind: 'Digital marketing', context: 'Progetto ITS',
    team: 'individuale', teamNote: 'lavoro individuale', status: 'didattico', featured: true,
    cover: '/img/p/cv-11.jpg',
    idea: 'Un B&B di quattro camere a Napoli: dalla Storia Instagram alla camera La Corte, fino alla verifica della disponibilità.',
    contribution: 'Ho curato posizionamento, tono di voce, piano editoriale, landing del weekend e prototipo del sito in cinque lingue.',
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
    id: 'puok', skill: 'Strategia di internazionalizzazione a Madrid', title: 'PUOK oltre Napoli', year: '2026', kind: 'Internazionalizzazione', context: 'Project work ITS',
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
    id: 'aegis', skill: 'Identità visiva e packaging', title: 'AEGIS', year: '2026', kind: 'Identità e prodotto', context: 'Progetto ITS',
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
    id: 'kpart', skill: 'Gestione dei ricambi · Hackathon Würth', title: 'K-PART', year: '2026', kind: 'Hackathon', context: 'Hackathon IMPACT per Würth',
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
    id: 'origini', skill: 'Posizionamento e lancio di pasta premium', title: 'Origini', year: '2026', kind: 'Grafica e marketing', context: 'Progetto ITS',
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
    id: 'vesu', skill: 'Marketing e piano social', title: 'Vesù Hostel', year: '2027', kind: 'Piano social', context: 'Project work ITS',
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

/*
 * Progetti: una sola lista (projects), un solo dato per progetto. In evidenza o secondario è il campo featured;
 * le viste si ricavano da qui e non si ricopiano. Per spostare un progetto basta cambiare featured o l'ordine sopra.
 */
export const featuredProjects: Project[] = projects.filter((p) => p.featured);
export const secondaryProjects: Project[] = projects.filter((p) => !p.featured);
export const projectById = (id: string) => projects.find((p) => p.id === id);

/*
 * Darioflix (scena 02): i progetti in evidenza nel televisore, nell'ordine di lettura del catalogo.
 * Titolo, idea, contributo, collegamenti e approfondimento vengono dai dati del progetto (sopra): non si ricopiano.
 * Reflecto non ha una scheda nello scaffale: i suoi testi sono qui. PUOK e Reflecto hanno un approfondimento a
 * schermo intero (data/cases.ts, content/cases/*.md) che si apre con "Scopri il caso".
 * still: il fotogramma mostrato nella TV (16:9 con bande nere). trailer: quando arriverà il trailer, il video si
 * scorre con lo scroll (nessuna riproduzione a tempo); finché manca si mostra still.
 * drawn: un trailer disegnato su canvas, legato allo scroll del progetto (PUOK e Reflecto, vedi lib/puok.ts e lib/reflecto.ts).
 */
export interface DfItem {
  id: string; title: string; sub: string;
  /** l'idea: un paragrafo, o più paragrafi in ordine; nella scheda Darioflix **parole** = evidenziate */
  idea: string | string[]; roleLabel: string; role: string;
  /** dicitura del pulsante di approfondimento (predefinita: "Approfondisci il caso"); **parole** anche in role */
  caseLabel?: string;
  poster: string; posterSet: string; still: string;
  trailer?: { src: string };
  /** trailer disegnato su canvas 2D (lib/puok.ts, lib/reflecto.ts): sostituisce still nella TV, guidato dal progresso */
  drawn?: 'puok' | 'reflecto';
  project: Project | null;
  links: { label: string; url: string }[];
}
const dfPoster = (id: string) => ({ poster: `/img/darioflix/${id}-640.webp`, posterSet: `/img/darioflix/${id}-640.webp 640w, /img/darioflix/${id}-1280.webp 1280w` });
const fromProject = (id: string, still?: string): DfItem => {
  const p = projectById(id)!;
  return {
    id, title: p.title, sub: `${p.kind} · ${p.context}`, idea: p.idea,
    // senza un contributo personale confermato si mostra cosa è stato realizzato, come nella scheda del progetto
    roleLabel: p.contribution ? 'Il mio contributo' : deliveredLabel(p), role: p.contribution ?? p.delivered,
    ...dfPoster(id), still: still ?? `/img/darioflix/${id}-1280.webp`, project: p, links: p.links,
  };
};
export const darioflix = {
  logo: { src: '/img/darioflix/logo.webp', w: 800, h: 205 },
  title: 'Progetti in evidenza',
  items: [
    fromProject('viva', '/img/darioflix/viva-still.webp'),
    fromProject('casa-vico'),
    // trailer 03: il viaggio da Napoli a Madrid disegnato nella TV, scorso con lo scroll (la locandina resta).
    // Testi della scheda Darioflix (la scheda del progetto nello scaffale resta la sua); approfondimento #puok
    {
      ...fromProject('puok'), drawn: 'puok',
      title: 'PUOK oltre Napoli', sub: 'Marketing internazionale · Progetto ITS',
      idea: [
        'Come portare il gusto di Napoli a Madrid senza perdere l\'identità di PUOK?',
        'Una strategia di internazionalizzazione che parte da un **food truck**, **sei settimane di test** e un menù che mette in dialogo due culture gastronomiche.',
      ],
      roleLabel: 'Il mio contributo',
      role: 'Ho sviluppato il piano di ingresso nel mercato spagnolo, dall\'analisi dei consumatori alla strategia di lancio, fino alla realizzazione della campagna di comunicazione.',
      caseLabel: 'Scopri il caso',
    },
    {
      // la coautrice è nominata solo nell'approfondimento (content/cases/reflecto.md)
      id: 'reflecto', title: 'Reflecto', sub: 'Product design e intelligenza artificiale · Progetto ITS',
      idea: [
        '**E se fosse lo specchio a suggerirti cosa indossare?**',
        'Reflecto trasforma un gesto quotidiano in un\'esperienza personalizzata. Grazie all\'intelligenza artificiale, suggerisce outfit in base al meteo, agli impegni e ai gusti personali, permettendoti di provarli virtualmente.',
      ],
      roleLabel: 'Il mio contributo',
      role: 'Ho contribuito allo sviluppo del concept, alla progettazione dell\'esperienza utente e alla definizione delle funzionalità dello specchio, dal guardaroba digitale alla **prova virtuale degli abiti**.',
      caseLabel: 'Scopri il caso',
      ...dfPoster('reflecto'), still: '/img/darioflix/reflecto-1280.webp', project: null, links: [],
      // trailer 04 (Reflecto v3): logo, look iniziale, sport, ufficio, sera, locandina; sei intervalli uguali
      drawn: 'reflecto',
    },
  ] as DfItem[],
};
export const dfIds = new Set(darioflix.items.map((i) => i.id));
/** ordine della lista dello scaffale, dei DVD sulla scrivania e dei link #id: i progetti già in Darioflix non ci sono */
export const projectOrder: Project[] = [...featuredProjects, ...secondaryProjects].filter((p) => !dfIds.has(p.id));

/** chi ha realizzato il lavoro, in prima persona: "ho" se individuale, "abbiamo" se di gruppo, neutro se non confermato */
export function deliveredLabel(p: Project) {
  if (p.team === 'individuale') return 'Cosa ho realizzato';
  if (p.team === 'gruppo' || p.team === 'coppia' || p.team === 'idea condivisa') return 'Cosa abbiamo realizzato';
  return 'Realizzato nel progetto';
}

export const statusLabel: Record<Status, string> = {
  esperienza: 'Esperienza professionale',
  cliente: 'Lavoro per cliente',
  prototipo: 'Prototipo funzionante',
  proposta: 'Proposta · obiettivi non verificati',
  didattico: 'Caso didattico · nessun risultato osservato',
};

/**
 * "I miei complici digitali": i programmi confermati, in cinque gruppi per attività.
 * proof: la categoria ripetuta in HTML sotto il monitor, con una prova concreta.
 * Video: il programma usato per il backstage non è confermato, quindi la prova non nomina un software.
 */
export interface ToolGroup { group: string; items: string[]; proof: { what: string; text: string } }
export const tools: ToolGroup[] = [
  { group: 'Grafica', items: ['Illustrator', 'Photoshop', 'InDesign', 'Figma', 'Canva'],
    proof: { what: 'Illustrator', text: 'Il marchio di ClimbCity nasce dalle due C del nome.' } },
  { group: 'Video', items: ['Premiere Pro', 'After Effects', 'CapCut'],
    proof: { what: 'Video', text: 'Regia, riprese e montaggio del backstage di Forma & Colore.' } },
  { group: 'Social', items: ['Meta Business Suite', 'Instagram', 'Facebook', 'TikTok', 'LinkedIn', 'YouTube'],
    proof: { what: 'ClimbCity', text: 'Dai post di attesa ai contenuti dopo l’apertura.' } },
  { group: 'E-commerce e dati', items: ['Amazon Seller Central', 'Excel'],
    proof: { what: 'Excel', text: 'Controllo giornaliero dei margini sui prodotti venduti.' } },
  { group: 'Intelligenza artificiale', items: ['ChatGPT', 'Claude', 'Gemini'],
    proof: { what: 'VIVA Frame', text: 'Dalla simulazione al prototipo interattivo.' } },
];

export const cv = {
  /** cronologia completa: compare solo nel curriculum */
  experience: [
    { when: 'Dal 2018', where: 'Grafica freelance', desc: 'Identità visive, contenuti social e video per attività e professionisti.' },
    { when: '2022–2024', where: 'BS S.r.l.', desc: 'Gestione dell’account del marchio su Amazon FBA. Ricerca di mercato, fotografie, grafiche e parole chiave per un catalogo con più categorie, con prevalenza di ricambi auto.' },
    { when: '2019–2022', where: 'Global Dream S.r.l.s.', desc: 'Coordinamento delle spedizioni multicanale e successiva gestione delle vendite su Amazon FBA.' },
  ],
  education: [
    { when: 'In corso', what: 'ITS NewtechSi Academy, marketing, comunicazione e internazionalizzazione delle imprese' },
    { when: '12/11/2025', what: 'Grafico pubblicitario, ILAS · qualifica regionale EQF 4' },
    { when: '2025', what: 'Content Creator, 240 ore · Noesi Evolution, finanziato da Forma.Temp' },
    { when: '2024–25', what: 'EIPASS 7 Moduli, Certipass' },
    { when: '2005', what: 'Diploma di Ragioneria, 93/100' },
  ],
  languages: 'Inglese e spagnolo: buono.',
};

/**
 * Logo dell'intestazione. Per sostituire le iniziali con il logo definitivo: copiare il file SVG in
 * public/brand/logo.svg e scrivere qui logo: '/brand/logo.svg' (logoSize: larghezza e altezza del disegno).
 */
export const brand: { initials: string; logo: string | null; logoSize: [number, number] } = {
  initials: 'DM',
  logo: null,
  logoSize: [48, 28],
};

export const nav = [
  { href: '#profilo', label: 'Chi sono' },
  { href: '#darioflix', label: 'Progetti in evidenza' },
  { href: '#quaderno', label: 'Lavori grafici' },
  { href: '#video', label: 'Video' },
  { href: '#progetti', label: 'Altri progetti' },
  { href: '#cv', label: 'Curriculum' },
  { href: '#contatti', label: 'Contatti' },
];
