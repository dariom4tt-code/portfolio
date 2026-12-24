import { Fragment, useEffect, useState } from 'react';
import { parseCase, type CaseDoc, type CaseBlock, type Inline } from '../../lib/caseMd';
import { cases, type CaseMedia, type CaseImage } from '../../data/cases';

/** testi dei casi, caricati solo all'apertura */
const sources = import.meta.glob<string>('../../content/cases/*.md', { query: '?raw', import: 'default' });
const docs = new Map<string, CaseDoc>();
function loadCase(id: string) {
  const load = sources[`../../content/cases/${id}.md`];
  if (!load) return Promise.resolve(null);
  return load().then((md) => { const d = parseCase(md); docs.set(id, d); return d; });
}

function Text({ v }: { v: Inline }) {
  return <>{v.map((x, i) => (x.b ? <strong key={i}>{x.t}</strong> : x.i ? <em key={i}>{x.t}</em> : <Fragment key={i}>{x.t}</Fragment>))}</>;
}

function Img({ img, eager }: { img: CaseImage; eager?: boolean }) {
  return <img src={img.src} alt={img.alt} width={img.w} height={img.h} loading={eager ? 'eager' : 'lazy'} decoding="async" />;
}

function Media({ m }: { m: CaseMedia }) {
  if (m.k === 'image') return <figure className="study__fig"><Img img={m.img} /></figure>;
  return (
    <ul className={`study__row study__row--${m.items.length}`} aria-label={m.label}>
      {m.items.map((x) => <li key={x.src}><Img img={x} /></li>)}
    </ul>
  );
}

/**
 * Approfondimento a schermo intero (dentro la finestra dei casi dello scaffale): apertura con copertina, titolo,
 * sottotitolo e categorie; poi le sezioni numerate alternate alle immagini; competenze come etichette; pulsanti.
 */
export function CaseStudy({ id, onClose }: { id: string; onClose: () => void }) {
  const meta = cases[id];
  const [doc, setDoc] = useState<CaseDoc | null>(() => docs.get(id) ?? null);
  useEffect(() => {
    let on = true;
    if (!docs.has(id)) void loadCase(id).then((d) => { if (on) setDoc(d); });
    else setDoc(docs.get(id)!);
    return () => { on = false; };
  }, [id]);
  if (!meta) return null;

  const block = (b: CaseBlock, i: number) => {
    switch (b.k) {
      case 'p': return <p key={i}><Text v={b.text} /></p>;
      case 'lead': return <p key={i} className="study__lead"><strong><Text v={b.text} /></strong></p>;
      case 'claim': return <h2 key={i} className="study__claim"><Text v={b.text} /></h2>;
      case 'list': return <ul key={i} className="study__list">{b.items.map((x, j) => <li key={j}><Text v={x} /></li>)}</ul>;
      case 'tags': return <ul key={i} className="study__tags" aria-label="Competenze applicate">{b.items.map((x) => <li key={x}>{x}</li>)}</ul>;
      case 'action': return null; // i pulsanti si raccolgono in fondo alla sezione
    }
  };
  const action = (label: string) => {
    const a = meta.actions[label];
    if (a === null || a === undefined) return null;
    if (a === 'close') return <button key={label} type="button" className="btn btn--ghost" onClick={onClose}>{label}</button>;
    const m = /^(.*?)\s*↗$/.exec(label);
    return <a key={label} className="btn btn--fill" href={a} target="_blank" rel="noopener">{m ? m[1] : label}{m && <> <span aria-hidden="true">↗</span></>}</a>;
  };

  return (
    <article className="study" data-theme={meta.theme} aria-labelledby={`study-${id}`} aria-busy={!doc}>
      <header className="study__hero">
        <div className="study__cover"><Img img={meta.cover} eager /></div>
        <div className="study__intro">
          <h1 id={`study-${id}`} className="study__title">{doc?.title ?? ''}</h1>
          {doc?.subtitle && <h3 className="study__subtitle"><Text v={doc.subtitle} /></h3>}
          {doc?.categories && <p className="study__cats"><strong><Text v={doc.categories} /></strong></p>}
          {doc?.notes.map((n, i) => <p key={i} className="study__note"><Text v={n} /></p>)}
        </div>
      </header>
      {doc?.sections.map((s) => {
        const actions = s.blocks.filter((b): b is Extract<CaseBlock, { k: 'action' }> => b.k === 'action').map((b) => action(b.label)).filter(Boolean);
        const media = meta.media[s.n ?? s.title] ?? [];
        // una sezione fatta solo di pulsanti nascosti non si mostra
        if (s.blocks.every((b) => b.k === 'action') && actions.length === 0) return null;
        return (
          <section key={s.title} className={`study__sec${s.n ? '' : ' study__sec--plain'}`}>
            <div className="study__text">
              <h3 className="study__h">{s.n && <span className="study__n">{s.n} — </span>}{s.title}</h3>
              {s.blocks.map(block)}
              {actions.length > 0 && <p className="study__actions">{actions}</p>}
            </div>
            {media.map((m, i) => <Media key={i} m={m} />)}
          </section>
        );
      })}
    </article>
  );
}
