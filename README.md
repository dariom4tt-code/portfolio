# Portfolio di Dario

Sito one-page in **React + TypeScript + Vite**, animazioni con **GSAP + ScrollTrigger** (scroll nativo), pubblicato come sito statico su Cloudflare Workers.

## Comandi

```bash
npm install
npm run dev        # sviluppo: http://localhost:5173
npm run build      # controllo TypeScript + build di produzione in dist/
npm run preview    # anteprima della build: http://localhost:4173
```

## Struttura

- `src/data/site.ts` — **tutti i contenuti**: testi, immagini, ruolo personale, stato del progetto, link. Un campo `null` non viene mostrato (nessun "link da inserire" pubblico). `documents.cvPdf` attiva "Scarica il CV".
- `src/components/` — `Hero` (prima schermata), `DvdCase` (custodia CSS 3D a livelli), `Header`, `sections/` (Chi sono, Quaderno, Video, Progetti, CV, Contatti)
- `src/animations/heroTimeline.ts` — timeline legata allo scroll: rotazione → apertura → disco → primo progetto. Versioni desktop/telefono con `gsap.matchMedia`; con movimento ridotto nessuna sequenza.
- `src/scenes/` — il palco unico: `layout.ts` (lunghezza di ogni scena e delle transizioni), `Stage.tsx` (scroll nativo con palco fisso, scena attiva, transizione a retino, binario numerato), `nav.ts` (menu e link interni portano alla scena con un avanti veloce; Indietro/Avanti del browser; `#viva`, `#puok`… aprono il caso sullo scaffale)
- `src/styles/` — token, base e stili per sezione
- `public/` — immagini, font locali, favicon, `_headers`, `404.html` (copiati così come sono in `dist/`)
- `legacy/` — il sito statico precedente, tenuto come riferimento

Anchor condivisi: `#profilo #quaderno #video #progetti #viva #puok #casa-vico #aegis #kpart #origini #vesu #cv #contatti`.

## Pubblicazione su Cloudflare

`wrangler.jsonc` serve la cartella `./dist`. Nelle impostazioni del Worker **portfolio** (Workers Builds):
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

## Materiali del portfolio (cartelle fuori da `public/`)

- `cover/` — copertina 1920×1080 generata in canvas (`cover.html`, `cover.js`) e PNG di prova
- `system/tokens.css` — colori, font e mezzatinta condivisi da sito, PDF e CV
- `pdf/portfolio.css` + `tools/tools-build-pdf.py` — generano il portfolio PDF 16:9 (`python3 tools/tools-build-pdf.py`, poi `tools/tools-pdf.js` con Playwright)
- `assets/` — font e immagini dei progetti (versioni web)

Non versionati di proposito (repository pubblico): `private.json` (email e telefono), `cv/` e i PDF generati, le slide K-PART con marchio Würth.

## Prototipo precedente (ramo `prototipo-sito`)

Il sito statico pubblicato fino a oggi è in `legacy/` (`legacy/index.html`, `legacy/style.css`, `legacy/js/`); `tools/build-site.py` ora scrive lì.
