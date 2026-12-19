import { gsap, prefersReduced } from '../lib/gsap';
import { projects } from '../data/site';
import { seg, stage, sceneAt } from './layout';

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
const requestProject = (id: string | null) => listeners.forEach((fn) => fn(id));

let travel: gsap.core.Tween | null = null;
const osd = () => document.getElementById('ff-osd');

export function resolve(hash: string): { scene: string; project: string | null } | null {
  const id = decodeURIComponent(hash.replace(/^#/, ''));
  if (!id || id === 'top') return { scene: 'top', project: null };
  if (isProject(id)) return { scene: 'progetti', project: id };
  if (seg(id)) return { scene: id, project: null };
  if (id === 'strumenti') return { scene: 'cv', project: null };
  return null;
}

function focusScene(id: string) {
  const h = document.querySelector<HTMLElement>(`#${CSS.escape(id)} [data-scene-title]`);
  h?.focus({ preventScroll: true });
}

export function navigate(hash: string, opts: { instant?: boolean; push?: boolean; focus?: boolean } = {}) {
  const r = resolve(hash);
  if (!r) return false;
  if (opts.push) history.pushState(null, '', r.scene === 'top' && !r.project ? location.pathname : `#${r.project ?? r.scene}`);
  if (!r.project) requestProject(null);

  const arrive = () => {
    if (r.project) requestProject(r.project);
    else if (opts.focus) focusScene(r.scene);
  };

  if (prefersReduced()) {
    document.getElementById(r.scene)?.scrollIntoView({ block: 'start' });
    arrive();
    return true;
  }

  const target = seg(r.scene).start + 1;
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
  if (el && steps > 1) { el.textContent = `${to > from ? '▶▶' : '◀◀'} ${String(from + 1).padStart(2, '0')} → ${String(to + 1).padStart(2, '0')}`; el.classList.add('is-on'); }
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
  const onPop = () => navigate(location.hash, { focus: false });
  document.addEventListener('click', onClick);
  addEventListener('popstate', onPop);
  return () => { document.removeEventListener('click', onClick); removeEventListener('popstate', onPop); };
}
