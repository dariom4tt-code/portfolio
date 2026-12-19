import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, useGSAP);

export { gsap, ScrollTrigger, useGSAP };

export const MQ = {
  desktop: '(min-width: 821px) and (prefers-reduced-motion: no-preference)',
  mobile: '(max-width: 820px) and (prefers-reduced-motion: no-preference)',
  reduced: '(prefers-reduced-motion: reduce)',
} as const;

export const prefersReduced = () => matchMedia(MQ.reduced).matches;
