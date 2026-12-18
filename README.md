# Portfolio di Dario

Sito statico (HTML e CSS, nessuna libreria da installare), pubblicato con Cloudflare Workers.

- `public/index.html` — la pagina; le parti **da completare** sono segnate con il commento `DA COMPLETARE` e appaiono in arancione nel sito
- `public/style.css` — stile, tema chiaro e scuro, impaginazione per smartphone
- `public/img/` — immagini dei progetti
- `wrangler.jsonc` — configurazione di Cloudflare (nome del Worker: `portfolio`)

## Pubblicazione su Cloudflare (una volta sola)

1. Cloudflare → **Workers & Pages → Create → Import a repository**, scegli `dariom4tt-code/portfolio`.
2. Nome del progetto: **portfolio** (l'indirizzo diventa `portfolio.<tuo-sottodominio>.workers.dev`).
3. Build command: vuoto. Deploy command: `npx wrangler deploy`.
4. Da lì ogni modifica su `main` viene pubblicata da sola.

## Provarlo sul computer

Apri `public/index.html` nel browser, oppure `npx wrangler dev`.

## Materiali del portfolio (cartelle fuori da `public/`)

- `cover/` — copertina 1920×1080 generata in canvas (`cover.html`, `cover.js`) e PNG di prova
- `system/tokens.css` — colori, font e mezzatinta condivisi da sito, PDF e CV
- `pdf/portfolio.css` + `tools/tools-build-pdf.py` — generano il portfolio PDF 16:9 (`python3 tools/tools-build-pdf.py`, poi `tools/tools-pdf.js` con Playwright)
- `assets/` — font e immagini dei progetti (versioni web)

Non versionati di proposito (repository pubblico): `private.json` (email e telefono), `cv/` e i PDF generati, le slide K-PART con marchio Würth.

## Prototipo del sito (ramo `prototipo-sito`)

`public/` contiene il prototipo: apertura del DVD con lo scroll, scaffale dei progetti, caso studio Casa Vico, sezione video con TV CRT e VHS, CV e contatti. Provarlo: `cd public && python3 -m http.server` e aprire http://localhost:8000.
I video si collegano in `public/js/site.js` (array `V`); i link ai prototipi si inseriscono solo dopo averli verificati.
