import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Vista ingrandibile (bacheca, immagini del quaderno): due dita, rotella con Ctrl, + e −, o doppio tocco per
 * ingrandire; un dito o il mouse per spostarsi. Il contenuto è largo quanto la vista (altezza = larghezza × ratio)
 * e resta centrato finché è più piccolo della vista. Un tocco fermo arriva al contenuto (link, zone cliccabili);
 * dopo un trascinamento no.
 */
export function ZoomPane({ ratio, children, fit = 'width', label = 'Immagine' }: { ratio: number; children: ReactNode; fit?: 'width' | 'contain'; label?: string }) {
  const vp = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const st = useRef({ s: 1, x: 0, y: 0 });
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ d: number; s: number; moved: boolean; lx: number; ly: number } | null>(null);
  const dragged = useRef(false);
  const [scale, setScale] = useState(1);

  /** larghezza del contenuto a scala 1: tutta la vista, o quanto basta perché l'immagine intera ci stia */
  const baseW = () => {
    const v = vp.current!;
    return fit === 'contain' ? Math.min(v.clientWidth, v.clientHeight / ratio) : v.clientWidth;
  };
  const apply = () => {
    const v = vp.current, el = inner.current;
    if (!v || !el) return;
    const W = v.clientWidth, H = v.clientHeight, t = st.current, bw = baseW();
    el.style.width = `${bw}px`;
    const cw = bw * t.s, ch = bw * ratio * t.s;
    t.x = cw <= W ? (W - cw) / 2 : Math.min(0, Math.max(W - cw, t.x));
    t.y = ch <= H ? (H - ch) / 2 : Math.min(0, Math.max(H - ch, t.y));
    el.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.s})`;
    setScale(t.s);
  };
  const zoomAt = (ns: number, cx?: number, cy?: number) => {
    const v = vp.current;
    if (!v) return;
    const t = st.current, n = Math.min(4, Math.max(1, ns));
    const px = cx ?? v.clientWidth / 2, py = cy ?? v.clientHeight / 2;
    t.x = px - (px - t.x) * (n / t.s); t.y = py - (py - t.y) * (n / t.s); t.s = n;
    apply();
  };
  useEffect(() => {
    apply();
    const v = vp.current;
    if (!v) return;
    const ro = new ResizeObserver(apply);
    ro.observe(v);
    // Ctrl + rotella (e il pizzico del trackpad, che arriva così): ingrandisce sotto il puntatore
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const r = v.getBoundingClientRect();
      zoomAt(st.current.s * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    };
    v.addEventListener('wheel', onWheel, { passive: false });
    return () => { ro.disconnect(); v.removeEventListener('wheel', onWheel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const local = (e: React.PointerEvent) => { const r = vp.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const onDown = (e: React.PointerEvent) => {
    pts.current.set(e.pointerId, local(e));
    const p = [...pts.current.values()];
    dragged.current = false;
    gesture.current = { d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0, s: st.current.s, moved: false, lx: p[0].x, ly: p[0].y };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!pts.current.has(e.pointerId) || !gesture.current) return;
    const before = pts.current.get(e.pointerId)!, now = local(e);
    pts.current.set(e.pointerId, now);
    const g = gesture.current, p = [...pts.current.values()];
    if (p.length > 1) {
      const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (!g.d) g.d = d;
      dragged.current = true;
      zoomAt(g.s * (d / g.d), (p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2);
      return;
    }
    if (!g.moved && Math.hypot(now.x - g.lx, now.y - g.ly) < 6) return;
    if (!g.moved) { g.moved = true; dragged.current = true; vp.current?.setPointerCapture(e.pointerId); }
    st.current.x += now.x - before.x; st.current.y += now.y - before.y;
    apply();
  };
  const onUp = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId);
    if (pts.current.size === 0) gesture.current = null;
    else { const p = [...pts.current.values()][0]; gesture.current = { d: 0, s: st.current.s, moved: true, lx: p.x, ly: p.y }; }
  };
  const lastTap = useRef(0);
  const onClickCapture = (e: React.MouseEvent) => {
    if (dragged.current) { e.preventDefault(); e.stopPropagation(); dragged.current = false; return; }
    if ((e.target as Element).closest('a')) return;
    // doppio tocco: ingrandisce lì, o torna alla vista intera
    const now = performance.now();
    if (now - lastTap.current < 320) { const r = vp.current!.getBoundingClientRect(); zoomAt(st.current.s > 1.2 ? 1 : 2.4, e.clientX - r.left, e.clientY - r.top); lastTap.current = 0; }
    else lastTap.current = now;
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(st.current.s * 1.5); }
    if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomAt(st.current.s / 1.5); }
    if (e.key === '0') { e.preventDefault(); zoomAt(1); }
    const step = 60, k = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (k && st.current.s > 1) { e.preventDefault(); e.stopPropagation(); st.current.x += k[0]; st.current.y += k[1]; apply(); }
  };
  return (
    <>
      <div className="zv" ref={vp} role="group" aria-roledescription="vista ingrandibile" aria-label={label} tabIndex={0}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClickCapture={onClickCapture} onKeyDown={onKey}>
        <div className="zv__in" ref={inner}>{children}</div>
      </div>
      <div className="zv__ctl">
        <button type="button" className="nbk__arrow" onClick={() => zoomAt(st.current.s / 1.5)} disabled={scale <= 1} aria-label="Riduci"><span aria-hidden="true">−</span></button>
        <button type="button" className="btn btn--ghost" onClick={() => zoomAt(1)} disabled={scale <= 1}>Vista intera</button>
        <button type="button" className="nbk__arrow" onClick={() => zoomAt(st.current.s * 1.5)} disabled={scale >= 4} aria-label="Ingrandisci"><span aria-hidden="true">+</span></button>
      </div>
    </>
  );
}
