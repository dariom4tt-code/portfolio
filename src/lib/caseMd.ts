/*
 * Approfondimenti dei progetti: il testo si scrive in Markdown (src/content/cases/*.md) e qui diventa una lista di
 * blocchi. Il sottoinsieme riconosciuto è quello dei testi forniti:
 *   # titolo · ## frase in evidenza · ### sottotitolo o titolo di sezione ("### 01 — La sfida" = sezione numerata)
 *   paragrafi con **grassetto** e *corsivo* · elenchi "- voce" · paragrafo tutto in grassetto (titoletto)
 *   `etichetta` `etichetta` … (competenze) · **[ DICITURA ]** (pulsante, l'azione si sceglie nei dati del caso)
 * Ciò che precede la prima sezione è l'apertura: titolo, sottotitolo, categorie e note.
 */
export type Inline = { t: string; b?: boolean; i?: boolean }[];
export type CaseBlock =
  | { k: 'p'; text: Inline }
  | { k: 'lead'; text: Inline } // paragrafo tutto in grassetto
  | { k: 'claim'; text: Inline } // ## frase in evidenza
  | { k: 'list'; items: Inline[] }
  | { k: 'tags'; items: string[] }
  | { k: 'action'; label: string };
export interface CaseSection { n: string | null; title: string; blocks: CaseBlock[] }
export interface CaseDoc { title: string; subtitle: Inline | null; categories: Inline | null; notes: Inline[]; sections: CaseSection[] }

/** **grassetto** e *corsivo* dentro una riga (i delimitatori non si vedono) */
export function inline(s: string): Inline {
  const out: Inline = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ t: s.slice(last, m.index) });
    out.push(m[1] !== undefined ? { t: m[1], b: true } : { t: m[2], i: true });
    last = re.lastIndex;
  }
  if (last < s.length) out.push({ t: s.slice(last) });
  return out;
}

export function parseCase(md: string): CaseDoc {
  const doc: CaseDoc = { title: '', subtitle: null, categories: null, notes: [], sections: [] };
  let sec: CaseSection | null = null;
  // paragrafi separati da righe vuote; le voci di elenco consecutive stanno insieme
  const paras = md.replace(/\r/g, '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  for (const p of paras) {
    const lines = p.split('\n').map((l) => l.trim());
    const h = /^(#{1,3})\s+(.+)$/.exec(p);
    if (h && lines.length === 1) {
      const [, hashes, text] = h;
      if (hashes === '#') { doc.title = text; continue; }
      if (hashes === '##') { (sec?.blocks ?? []).push({ k: 'claim', text: inline(text) }); continue; }
      const num = /^(\d+)\s+—\s+(.+)$/.exec(text);
      if (!sec && !num && !doc.subtitle && doc.sections.length === 0 && !doc.categories) { doc.subtitle = inline(text); continue; }
      sec = { n: num ? num[1] : null, title: num ? num[2] : text, blocks: [] };
      doc.sections.push(sec);
      continue;
    }
    if (lines.every((l) => l.startsWith('- '))) { sec?.blocks.push({ k: 'list', items: lines.map((l) => inline(l.slice(2))) }); continue; }
    if (/^(`[^`]+`\s*)+$/.test(p)) { sec?.blocks.push({ k: 'tags', items: [...p.matchAll(/`([^`]+)`/g)].map((x) => x[1]) }); continue; }
    const act = /^\*\*\[\s*(.+?)\s*\]\*\*$/.exec(p);
    if (act) { sec?.blocks.push({ k: 'action', label: act[1] }); continue; }
    const text = p.replace(/\n/g, ' ');
    const whole = /^\*\*([^*]+)\*\*$/.exec(text);
    if (!sec) {
      // apertura: la riga tutta in grassetto sono le categorie, il resto note (autori, tipo di progetto)
      if (whole && !doc.categories) doc.categories = inline(whole[1]);
      else doc.notes.push(inline(text));
      continue;
    }
    sec.blocks.push(whole ? { k: 'lead', text: inline(whole[1]) } : { k: 'p', text: inline(text) });
  }
  return doc;
}
