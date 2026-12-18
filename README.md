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
