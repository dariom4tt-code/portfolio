/* Copertina portfolio — Dario Matteucci
   Accento via query string: cover.html?accent=A7E8A1  (verde fosforo)  |  ?accent=88E0EB (ciano)
   Tutto il resto (base, testo, composizione) resta identico tra le due prove. */
(async () => {
  const q = new URLSearchParams(location.search);
  const ACC = '#' + (q.get('accent') || 'A7E8A1').replace('#', '');
  const BASE = '#0A0D0E', INK = '#F2F5F3';
  const W = 1920, H = 1080;
  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');

  await Promise.all([
    document.fonts.load('700 100px "Barlow Condensed"'),
    document.fonts.load('600 20px "Barlow Condensed"'),
    document.fonts.load('400 14px "Inter"'),
    document.fonts.load('600 14px "Inter"'),
    document.fonts.load('400 14px "JetBrains Mono"'),
    document.fonts.load('500 14px "JetBrains Mono"'),
  ]);

  /* ---------- utilità colore ---------- */
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = typeof a === 'string' ? hex(a) : a, B = typeof b === 'string' ? hex(b) : b; return A.map((v, i) => Math.round(v + (B[i] - v) * t)); };
  const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  /* ---------- retino ordinato (Bayer 8x8) ---------- */
  const bayer = (() => {
    let m = [[0, 2], [3, 1]];
    for (let n = 2; n < 8; n *= 2) {
      const k = m.length, out = [];
      for (let y = 0; y < k * 2; y++) { out.push([]); for (let x = 0; x < k * 2; x++) {
        const base = m[y % k][x % k] * 4;
        const add = [[0, 2], [3, 1]][Math.floor(y / k)][Math.floor(x / k)];
        out[y].push(base + add);
      } }
      m = out;
    }
    return m;
  })();
  const thr = (x, y) => (bayer[y & 7][x & 7] + 0.5) / 64;

  /* retina una funzione di tono (0..1) su una griglia di celle */
  function ditherFn(c, x0, y0, w, h, cell, size, toneFn, colorFn) {
    const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const t = toneFn(x0 + i * cell + cell / 2, y0 + j * cell + cell / 2);
      if (t > thr(i, j)) { c.fillStyle = colorFn(t); c.fillRect(x0 + i * cell + (cell - size) / 2, y0 + j * cell + (cell - size) / 2, size, size); }
    }
  }
  /* retina una maschera in scala di grigi disegnata su canvas; `under` riempie la silhouette */
  function ditherMask(c, mask, cell, size, colorFn, under) {
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
    const s = document.createElement('canvas'); s.width = cols; s.height = rows;
    const sc = s.getContext('2d', { willReadFrequently: true });
    sc.imageSmoothingQuality = 'high'; sc.drawImage(mask, 0, 0, cols, rows);
    const d = sc.getImageData(0, 0, cols, rows).data;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = (j * cols + i) * 4, t = d[k] / 255, a = d[k + 3] / 255;
      if (a < 0.2) continue;
      if (under && t > 0.05) { c.fillStyle = under; c.fillRect(i * cell, j * cell, cell, cell); }
      if (t > thr(i, j)) { c.fillStyle = colorFn(t); c.fillRect(i * cell + (cell - size) / 2, j * cell + (cell - size) / 2, size, size); }
    }
  }
  const newMask = () => { const m = document.createElement('canvas'); m.width = W; m.height = H; return [m, m.getContext('2d')]; };
  const gray = t => { const v = Math.round(t * 255); return `rgb(${v},${v},${v})`; };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  /* ---------- 1. fondale ---------- */
  ctx.fillStyle = BASE; ctx.fillRect(0, 0, W, H);
  const dimAcc = mix(BASE, ACC, 0.42), brightAcc = mix(ACC, INK, 0.25);
  ditherFn(ctx, 0, 0, W, H, 8, 6, (x, y) => {
    const d1 = Math.hypot(x - 1130, (y - 500) * 1.25) / 760;
    const d2 = Math.hypot(x - 1655, y - 900) / 430;
    const base = Math.pow(Math.max(0, 1 - d1), 1.5) * 0.5 + Math.pow(Math.max(0, 1 - d2), 1.3) * 0.62;
    const n = (Math.sin(x * 0.011 + Math.sin(y * 0.019) * 2.2) + Math.sin(y * 0.015 + x * 0.005) + 2) / 4;
    return Math.min(1, base * 1.7) * (0.45 + 0.55 * n) * (1 - (y / H) * 0.2);
  }, t => rgba(mix(dimAcc, brightAcc, Math.min(1, t * 1.3)), 0.38 + t * 0.55));

  /* ---------- 2. tipografia gigante dietro la custodia ---------- */
  function fitText(txt, font, weight, width, x, y, color, glow) {
    ctx.font = `${weight} 100px "${font}"`;
    const s = 100 * width / ctx.measureText(txt).width;
    ctx.font = `${weight} ${s}px "${font}"`;
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
    if (glow) { ctx.shadowColor = rgba(hex(ACC), 0.45); ctx.shadowBlur = 36; }
    ctx.fillText(txt, x, y);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    return s;
  }
  {
    ctx.font = '700 100px "Barlow Condensed"';
    const nameSize = 100 * 800 / ctx.measureText('MATTEUCCI').width;
    ctx.font = `700 ${nameSize}px "Barlow Condensed"`; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = INK;
    ctx.shadowColor = rgba(hex(ACC), 0.45); ctx.shadowBlur = 36;
    ctx.fillText('DARIO', 90, 335); ctx.fillText('MATTEUCCI', 90, 335 + nameSize * 0.86);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    ctx.font = '700 66px "Barlow Condensed"'; ctx.fillStyle = ACC;
    ctx.fillText('MARKETING DIGITALE E', 94, 335 + nameSize * 0.86 + 90);
    ctx.fillText('COMUNICAZIONE VISIVA', 94, 335 + nameSize * 0.86 + 160);
  }

  /* etichette tecniche (monospaziato) */
  ctx.font = '500 15px "JetBrains Mono"'; ctx.fillStyle = rgba(hex(INK), 0.78);
  ctx.letterSpacing = '3px';
  ctx.fillText('PORTFOLIO / 2026', 90, 96);
  ctx.textAlign = 'right'; ctx.fillText('AMAZON E-COMMERCE · GRAFICA · VIDEO', W - 90, 96); ctx.textAlign = 'left';
  ctx.fillStyle = rgba(hex(ACC), 0.9); ctx.fillRect(90, 118, 56, 2);
  ctx.font = '400 15px "JetBrains Mono"'; ctx.fillStyle = rgba(hex(INK), 0.62);
  ['SCANSIONA PER APRIRE IL SITO', 'SELEZIONE DI LAVORI · CASI STUDIO', 'VERSIONE PER LA TUTOR'].forEach((l, i) => ctx.fillText(l, 300, 944 + i * 26));
  ctx.letterSpacing = '0px';

  /* ---------- 3. televisore CRT con retino ---------- */
  const tv = { x: 1300, y: 695, w: 470, h: 290 };
  const scr = { x: 1325, y: 772, w: 330, h: 236, r: 30 };
  {
    const [m, c] = newMask();
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.lineCap = 'round'; c.translate(120, 0);
    // antenne
    c.strokeStyle = gray(0.9); c.lineWidth = 7;
    c.beginPath(); c.moveTo(1535, 748); c.lineTo(1425, 612); c.moveTo(1535, 748); c.lineTo(1655, 598); c.stroke();
    [[1425, 612], [1655, 598]].forEach(([x, y]) => { c.fillStyle = gray(1); c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); });
    c.fillStyle = gray(0.75); c.beginPath(); c.ellipse(1535, 748, 46, 20, 0, Math.PI, 0); c.fill();
    // scocca
    const g = c.createLinearGradient(0, tv.y, 0, tv.y + tv.h);
    g.addColorStop(0, gray(0.72)); g.addColorStop(0.5, gray(0.46)); g.addColorStop(1, gray(0.28));
    c.fillStyle = g; rr(c, tv.x, tv.y, tv.w, tv.h, 34); c.fill();
    c.strokeStyle = gray(0.95); c.lineWidth = 3; rr(c, tv.x + 5, tv.y + 5, tv.w - 10, tv.h - 10, 30); c.stroke();
    // cornice schermo
    c.fillStyle = gray(0.16); rr(c, scr.x - 14, scr.y - 14, scr.w + 28, scr.h + 28, scr.r + 12); c.fill();
    c.strokeStyle = gray(0.85); c.lineWidth = 3; rr(c, scr.x - 14, scr.y - 14, scr.w + 28, scr.h + 28, scr.r + 12); c.stroke();
    // pannello comandi
    c.strokeStyle = gray(0.7); c.lineWidth = 2; c.beginPath(); c.moveTo(1672, 780); c.lineTo(1672, 1004); c.stroke();
    [[1716, 832], [1716, 906]].forEach(([x, y]) => {
      const rg = c.createRadialGradient(x - 7, y - 7, 2, x, y, 26);
      rg.addColorStop(0, gray(1)); rg.addColorStop(1, gray(0.38));
      c.fillStyle = rg; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill();
      c.strokeStyle = gray(0.05); c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12, y - 15); c.stroke();
    });
    c.fillStyle = gray(0.85); for (let i = 0; i < 6; i++) c.fillRect(1690, 950 + i * 9, 52, 3);
    // piedini
    c.fillStyle = gray(0.4); rr(c, tv.x + 40, tv.y + tv.h - 2, 60, 14, 4); c.fill(); rr(c, tv.x + tv.w - 100, tv.y + tv.h - 2, 60, 14, 4); c.fill();
    const body = mix(BASE, ACC, 0.10);
    ditherMask(ctx, m, 5, 4, t => rgba(mix(mix(BASE, ACC, 0.7), mix(INK, ACC, 0.12), Math.min(1, t * 1.25)), 0.6 + t * 0.4), rgba(mix(BASE, ACC, 0.16)));
  }
  // schermo: video leggibile (segnaposto) + scanline leggere
  {
    ctx.save(); ctx.translate(120, 0); rr(ctx, scr.x, scr.y, scr.w, scr.h, scr.r); ctx.clip();
    const g = ctx.createLinearGradient(0, scr.y, 0, scr.y + scr.h);
    g.addColorStop(0, rgba(mix(BASE, ACC, 0.22))); g.addColorStop(1, rgba(mix(BASE, ACC, 0.05)));
    ctx.fillStyle = g; ctx.fillRect(scr.x, scr.y, scr.w, scr.h);
    ditherFn(ctx, scr.x, scr.y, scr.w, scr.h, 4, 3, (x, y) => {
      const d = Math.hypot((x - (scr.x + scr.w * 0.5)) / 1.5, y - (scr.y + scr.h * 0.42)) / 150;
      return Math.max(0, 1 - d) * 0.8;
    }, t => rgba(mix(ACC, INK, 0.3), 0.25 + t * 0.55));
    ctx.fillStyle = rgba(hex(INK), 0.95);
    ctx.font = '700 58px "Barlow Condensed"'; ctx.textAlign = 'center'; ctx.fillText('PORTFOLIO', scr.x + scr.w / 2, scr.y + scr.h / 2 + 14);
    ctx.font = '500 12px "JetBrains Mono"'; ctx.letterSpacing = '2px'; ctx.fillStyle = rgba(hex(ACC), 1);
    ctx.fillText('ONLINE · 2026', scr.x + scr.w / 2, scr.y + scr.h / 2 + 40);
    ctx.textAlign = 'left'; ctx.fillStyle = rgba(hex(INK), 0.9);
    ctx.fillText('▶ ON AIR', scr.x + 22, scr.y + 34); ctx.textAlign = 'right'; ctx.fillText('REC ●', scr.x + scr.w - 22, scr.y + scr.h - 22);
    ctx.textAlign = 'left'; ctx.letterSpacing = '0px';
    ctx.fillStyle = 'rgba(0,0,0,.20)'; for (let y = scr.y; y < scr.y + scr.h; y += 3) ctx.fillRect(scr.x, y, scr.w, 1);
    const vg = ctx.createRadialGradient(scr.x + scr.w / 2, scr.y + scr.h / 2, 60, scr.x + scr.w / 2, scr.y + scr.h / 2, 230);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); ctx.fillStyle = vg; ctx.fillRect(scr.x, scr.y, scr.w, scr.h);
    ctx.restore();
  }

  /* ---------- 4. custodia DVD trasparente ---------- */
  const cs = { x: 945, y: 200, w: 430, h: 610 };
  ctx.save();
  ctx.translate(cs.x + cs.w / 2, cs.y + cs.h / 2 + 18); ctx.rotate(-0.028); ctx.scale(1.07, 1.07); ctx.translate(-(cs.x + cs.w / 2), -(cs.y + cs.h / 2));
  // bagliore sotto la custodia
  const gl = ctx.createRadialGradient(cs.x + cs.w / 2, cs.y + cs.h + 20, 10, cs.x + cs.w / 2, cs.y + cs.h + 20, 300);
  gl.addColorStop(0, rgba(hex(ACC), 0.22)); gl.addColorStop(1, rgba(hex(ACC), 0));
  ctx.fillStyle = gl; ctx.fillRect(cs.x - 300, cs.y + cs.h - 120, cs.w + 600, 360);
  // corpo trasparente
  ctx.fillStyle = 'rgba(242,245,243,.045)'; rr(ctx, cs.x, cs.y, cs.w, cs.h, 16); ctx.fill();
  // inserto artwork (semi-opaco: la tipografia dietro resta percepibile)
  const ar = { x: cs.x + 44, y: cs.y + 16, w: cs.w - 60, h: cs.h - 32 };
  ctx.fillStyle = 'rgba(10,13,14,.52)'; ctx.fillRect(ar.x, ar.y, ar.w, ar.h);
  // artwork originale: disco + onde, retinati
  {
    const [m, c] = newMask(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const cx = ar.x + ar.w / 2, cy = ar.y + 330;
    const rg = c.createRadialGradient(cx - 30, cy - 40, 8, cx, cy, 112);
    rg.addColorStop(0, gray(1)); rg.addColorStop(0.65, gray(0.55)); rg.addColorStop(1, gray(0.22));
    c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, 112, 0, 7); c.fill();
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(cx, cy, 26, 0, 7); c.fill();
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = gray(0.8); c.lineWidth = 3;
    for (let r = 56; r < 112; r += 19) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); }
    c.fillStyle = gray(0.5); for (let i = 0; i < 4; i++) c.fillRect(ar.x, cy + 128 + i * 9, ar.w, 3 + i);
    ctx.save(); ctx.beginPath(); ctx.rect(ar.x, ar.y, ar.w, ar.h); ctx.clip();
    ditherMask(ctx, m, 4, 3, t => rgba(mix(mix(BASE, ACC, 0.8), mix(INK, ACC, 0.2), t), 0.75 + t * 0.25));
    ctx.restore();
  }
  ctx.save(); ctx.textBaseline = 'alphabetic';
  ctx.font = '500 11px "JetBrains Mono"'; ctx.letterSpacing = '2px'; ctx.fillStyle = rgba(hex(INK), .8);
  ctx.fillText('FRAME_01', ar.x + 16, ar.y + 28); ctx.textAlign = 'right'; ctx.fillText('2026', ar.x + ar.w - 16, ar.y + 28); ctx.textAlign = 'left';
  ctx.letterSpacing = '0px';
  ctx.font = '700 46px "Barlow Condensed"'; ctx.fillStyle = INK; ctx.fillText('DARIO MATTEUCCI', ar.x + 16, ar.y + ar.h - 66);
  ctx.fillStyle = ACC; ctx.fillRect(ar.x + 16, ar.y + ar.h - 46, 40, 2);
  ctx.font = '600 11px "Inter"'; ctx.letterSpacing = '1.6px'; ctx.fillStyle = rgba(hex(INK), .9);
  ctx.fillText('MARKETING DIGITALE E COMUNICAZIONE VISIVA', ar.x + 16, ar.y + ar.h - 24);
  ctx.restore();
  // dorso
  ctx.fillStyle = 'rgba(242,245,243,.10)'; ctx.fillRect(cs.x, cs.y, 34, cs.h);
  ctx.strokeStyle = 'rgba(242,245,243,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cs.x + 34, cs.y + 2); ctx.lineTo(cs.x + 34, cs.y + cs.h - 2); ctx.stroke();
  ctx.save(); ctx.translate(cs.x + 22, cs.y + cs.h - 24); ctx.rotate(-Math.PI / 2);
  ctx.font = '500 12px "JetBrains Mono"'; ctx.letterSpacing = '3px'; ctx.fillStyle = rgba(hex(INK), .85);
  ctx.fillText('DARIO MATTEUCCI — PORTFOLIO 2026', 0, 0); ctx.restore();
  ctx.fillStyle = ACC; ctx.fillRect(cs.x + 14, cs.y + 22, 8, 8);
  // bordo + riflessi plastica
  ctx.strokeStyle = 'rgba(242,245,243,.62)'; ctx.lineWidth = 2; rr(ctx, cs.x, cs.y, cs.w, cs.h, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(242,245,243,.22)'; ctx.lineWidth = 1; rr(ctx, cs.x + 8, cs.y + 8, cs.w - 16, cs.h - 16, 10); ctx.stroke();
  ctx.save(); rr(ctx, cs.x, cs.y, cs.w, cs.h, 16); ctx.clip();
  const sh = ctx.createLinearGradient(cs.x, cs.y, cs.x + cs.w, cs.y + cs.h);
  sh.addColorStop(0, 'rgba(242,245,243,.26)'); sh.addColorStop(0.32, 'rgba(242,245,243,.05)'); sh.addColorStop(0.34, 'rgba(242,245,243,0)'); sh.addColorStop(0.62, 'rgba(242,245,243,0)'); sh.addColorStop(0.66, 'rgba(242,245,243,.07)'); sh.addColorStop(1, 'rgba(242,245,243,0)');
  ctx.fillStyle = sh; ctx.fillRect(cs.x, cs.y, cs.w, cs.h); ctx.restore();
  ctx.restore();

  /* ---------- 5. rifinitura ---------- */
  ctx.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

  /* ---------- 6. link al sito (in basso a destra) ---------- */
  (function(){
    const px = 1230, py = 1016, pw = 600, ph = 44;
    ctx.save();
    ctx.fillStyle = rgba(hex(ACC), 1); rr(ctx, px, py, 210, ph, 4); ctx.fill();
    ctx.fillStyle = rgba(hex(BASE), 1); ctx.font = '700 26px "Barlow Condensed"'; ctx.letterSpacing = '2px'; ctx.textAlign = 'left';
    ctx.fillText('VAI AL SITO  ↗', px + 18, py + 31);
    ctx.strokeStyle = rgba(hex(ACC), 1); ctx.lineWidth = 2; rr(ctx, px, py, pw, ph, 4); ctx.stroke();
    ctx.fillStyle = rgba(hex(INK), 0.95); ctx.font = '500 16px "JetBrains Mono"'; ctx.letterSpacing = '1px';
    ctx.fillText('portfolio.dariom4tt.workers.dev', px + 228, py + 28);
    ctx.restore();
  })();
  document.body.dataset.ready = '1';
})();
