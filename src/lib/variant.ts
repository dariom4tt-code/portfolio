/*
 * Variante di anteprima "b" (?variante=b): proposte ancora in valutazione (didascalie dei complici digitali e
 * intestazione). Vale solo in anteprima (alias e versioni di Cloudflare, sviluppo locale), mai sul dominio pubblico:
 * i testi predefiniti restano quelli del sito finché Dario non approva.
 */
const PREVIEW = /(^localhost$)|(^127\.0\.0\.1$)|(-portfolio\.dariom4tt\.workers\.dev$)/;
/** anteprima o sviluppo locale: strumenti di verifica per i test, mai sul dominio pubblico */
export const previewHost = typeof location !== 'undefined' && PREVIEW.test(location.hostname);
export const variantB = previewHost
  && new URLSearchParams(location.search).get('variante') === 'b';
if (variantB) document.documentElement.dataset.variant = 'b';
