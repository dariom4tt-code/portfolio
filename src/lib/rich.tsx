import { Fragment } from 'react';

/** testo con enfasi: le parti tra **doppi asterischi** diventano <strong>, gli asterischi non si vedono */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/).map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>)}
    </>
  );
}

/** lo stesso testo senza segni di enfasi (texture, attributi, lettori di schermo) */
export const plain = (text: string) => text.replace(/\*\*/g, '');
