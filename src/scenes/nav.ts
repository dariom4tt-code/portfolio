import { gsap, prefersReduced, MQ } from '../lib/gsap';
import { projects, projectOrder, darioflix, dfIds } from '../data/site';
import { hasCase } from '../data/cases';
import { seg, stage, sceneAt, GAP, projectY, dfAt, dfTarget } from './layout';

/*
 * Navigazione tra le scene: menu, anchor, Indietro/Avanti e link diretti passano tutti da qui.
 * Con movimento ridotto il sito è una pagina normale e si usa scrollIntoView.
 */
const projectIds = new Set(projects.map((p) => p.id));
export const isProject = (id: string) => projectIds.has(id);

type Listener = (id: string | null) => void;
const listeners = new Set<Listener>();
/** lo scaffale ascolta qui quale progetto aprire (null = chiudere il pannello) */
export function onProjectRequest(fn: Listener) { listeners.add(fn); return () => { listeners.delete(fn); }; }
/** solo i progetti con una scheda aprono il pannello (Reflecto, in Darioflix, non ne ha) */
const requestProject = (id: string | null) => { if (id === null || isProject(id) || hasCase(id)) listeners.forEach((fn) => fn(id)); };
/*
 * Approfondimento a schermo intero aperto (scaffale): Indietro lo chiude e la pagina resta dov'era, sullo stesso
 * fotogramma del trailer. Lo scaffale dice qui quale caso è aperto.
 */
let shownCase: string | null = null;
export function caseShown(id: string | null) { shownCase = id; }

/*
 * Finestre sopra la pagina (lettore del quaderno, video, bacheca): ognuna aggiunge una voce alla cronologia,
 * così Indietro la chiude senza spostare la pagina. Chiudendola con il pulsante o con Escape si toglie la voce.
 */
let overlay: (() => void) | null = null;
let skipPop = 0;
/*
 * Lo scroll intorno a una finestra lo gestisce la pagina: tornando alla voce di prima il browser non deve rimettere
 * la posizione salvata all'apertura (arriverebbe dopo chi l'ha già sistemata). La modalità vale per voce della
 * cronologia: si imposta prima di aggiungere quella della finestra e torna automatica dopo la chiusura.
 */
const restoreAuto = () => setTimeout(() => { if (!overlay) history.scrollRestoration = 'auto'; }, 150);
export function openOverlay(close: () => void) {
  overlay = close;
  history.scrollRestoration = 'manual';
  history.pushState({ ov: 1 }, '', location.href);
}
/** la finestra si è chiusa da sola (pulsante, Escape): si toglie la sua voce dalla cronologia */
export function closeOverlay() {
  if (!overlay) return;
  overlay = null;
  if (history.state?.ov) { skipPop++; history.back(); } else restoreAuto();
}

let travel: gsap.core.Tween | null = null;
const osd = () => document.getElementById('ff-osd');

export function resolve(hash: string): { scene: string; project: string | null } | null {
  const id = decodeURIComponent(hash.replace(/^#/, ''));
  if (!id || id === 'top') return { scene: 'top', project: null };
  // progetti in evidenza: la pagina va al progetto in Darioflix e, se ha una scheda, si apre l'approfondimento
  if (dfIds.has(id)) return { scene: 'darioflix', project: id };
  if (isProject(id)) return { scene: 'progetti', project: id };
  if (seg(id)) return { scene: id, project: null };
  if (id === 'strumenti') return { scene: 'cv', project: null };
  return null;
}

/** dove arriva la pagina per una destinazione: inizio della scena; sul telefono il progetto scelto sta sulla
 *  linea di lettura sotto il DVD (la riga attiva segue lo scroll) */
export function targetOf(r: { scene: string; project: string | null }, stay = false) {
  const start = seg(r.scene).start + 1;
  // desktop, salto diretto al curriculum (menu, link del PDF): il testo del CV subito leggibile; la sequenza al prompt
  // del monitor si legge arrivandoci con lo scroll
  if (r.scene === 'cv' && !stage.flow) return Math.max(start, seg('cv').marks?.read0 ?? start);
  if (!r.project) return start;
  if (r.scene === 'darioflix') {
    // stay: già sul progetto (per esempio "Approfondisci il caso"), la pagina non si sposta
    // un approfondimento aperto da Darioflix: la pagina resta esattamente dov'è (stesso fotogramma del trailer)
    if (stay && hasCase(r.project) && sceneAt(scrollY) === seg('darioflix').index) return Math.round(scrollY);
    const n = darioflix.items.findIndex((x) => x.id === r.project) + 1, now = dfAt(scrollY);
    return stay && now.phase === 'item' && now.n === n && now.f < 1 ? Math.round(scrollY) : dfTarget(n);
  }
  if (!stage.flow) {
    // desktop: la posizione in cui il progetto è in primo piano nella lista (stessa riga, stesso DVD)
    const k = projectOrder.findIndex((p) => p.id === r.project);
    return k <= 0 || !matchMedia(MQ.desktop).matches ? start : projectY(k);
  }
  const sg = seg('progetti'), rows = [...document.querySelectorAll<HTMLElement>('#progetti .pindex__row')];
  const k = rows.findIndex((a) => a.getAttribute('href') === `#${r.project}`);
  if (k <= 0) return start;
  return Math.min(sg.end, Math.max(start, Math.round(rows[k].getBoundingClientRect().top + scrollY - (stage.band[sg.index] + GAP + 10))));
}

function focusScene(id: string) {
  const h = document.querySelector<HTMLElement>(`#${CSS.escape(id)} [data-scene-title]`);
  h?.focus({ preventScroll: true });
}

export function navigate(hash: string, opts: { instant?: boolean; push?: boolean; focus?: boolean } = {}) {
  const r = resolve(hash);
  if (!r) return false;
  // un link dentro una finestra aperta: la finestra si chiude e la sua voce di cronologia diventa la destinazione
  let replace = false;
  if (overlay) { const close = overlay; overlay = null; close(); replace = !!history.state?.ov; }
  const url = r.scene === 'top' && !r.project ? location.pathname : `#${r.project ?? r.scene}`;
  if (replace) history.replaceState(null, '', url);
  // la voce di un approfondimento è segnata: chiudendolo col pulsante si torna indietro di una voce
  else if (opts.push) history.pushState(r.project && hasCase(r.project) ? { study: r.project } : null, '', url);
  if (!r.project) requestProject(null);

  const arrive = () => {
    if (r.project) requestProject(r.project);
    else if (opts.focus) focusScene(r.scene);
  };

  if (prefersReduced()) {
    // un approfondimento aperto con un clic dalla pagina: la pagina resta dov'è
    if (!(opts.push && r.project && hasCase(r.project))) document.getElementById(r.scene)?.scrollIntoView({ block: 'start' });
    arrive();
    return true;
  }

  const target = targetOf(r, true);
  travel?.kill();
  const from = sceneAt(scrollY);
  const to = seg(r.scene).index;
  if (opts.instant || from === to && Math.abs(scrollY - target) < 4) {
    window.scrollTo({ top: target, behavior: 'instant' as ScrollBehavior });
    arrive();
    return true;
  }
  // avanti / indietro veloce: le scene intermedie scorrono rapide, come su un nastro
  const steps = Math.abs(to - from);
  const el = osd();
  if (el && steps > 1) { el.textContent = `${to > from ? '▶▶' : '◀◀'} ${String(from).padStart(2, '0')} → ${String(to).padStart(2, '0')}`; el.classList.add('is-on'); }
  const html = document.documentElement;
  html.style.scrollBehavior = 'auto';
  travel = gsap.to(window, {
    scrollTo: { y: target, autoKill: true },
    duration: Math.min(2.4, 0.9 + steps * 0.28 + Math.abs(target - scrollY) / stage.vh * 0.02),
    ease: 'power2.inOut',
    onComplete: () => { done(); arrive(); },
    onInterrupt: () => done(),
  });
  function done() { html.style.scrollBehavior = ''; el?.classList.remove('is-on'); travel = null; }
  return true;
}

/** intercetta i link interni (#…) e li trasforma in viaggi tra scene */
export function installLinkHandling() {
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a) return;
    const href = a.getAttribute('href')!;
    if (!resolve(href)) return;
    e.preventDefault();
    navigate(href, { push: true, focus: true });
  };
  const onPop = () => {
    if (skipPop) { skipPop--; restoreAuto(); return; }
    // Indietro con una finestra aperta: si chiude solo la finestra
    if (overlay) { const close = overlay; overlay = null; close(); restoreAuto(); return; }
    // Indietro con un approfondimento aperto: si chiude, la pagina non si sposta
    if (shownCase && resolve(location.hash)?.project !== shownCase) { requestProject(null); return; }
    // Avanti verso la voce di una finestra già chiusa: niente da fare
    if (history.state?.ov) return;
    navigate(location.hash, { focus: false });
  };
  document.addEventListener('click', onClick);
  addEventListener('popstate', onPop);
  return () => { document.removeEventListener('click', onClick); removeEventListener('popstate', onPop); };
}
