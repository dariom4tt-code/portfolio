import { useEffect } from 'react';
import { ScrollTrigger } from './lib/gsap';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Profile } from './components/sections/Profile';
import { Notebook } from './components/sections/Notebook';
import { VideoSection } from './components/sections/VideoSection';
import { Projects } from './components/sections/Projects';
import { Tools, Cv, Contact } from './components/sections/CvContact';
import { person } from './data/site';

/** Apertura diretta di un anchor (#viva da PDF o dopo un ricaricamento): React monta dopo il caricamento,
 *  quindi il salto nativo del browser va ripetuto una volta, senza animazione. */
function useInitialHash() {
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id && document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' });
    };
    go();
    const y0 = scrollY;
    document.fonts?.ready.then(() => {
      ScrollTrigger.refresh();
      if (Math.abs(scrollY - y0) < 4) go(); // non disturbare chi ha già iniziato a scorrere
    });
  }, []);
}

export default function App() {
  useInitialHash();
  return (
    <>
      <a className="skip" href="#profilo">Vai al contenuto</a>
      <Header />
      <main>
        <Hero />
        <Profile />
        <Notebook />
        <VideoSection />
        <Projects />
        <Tools />
        <Cv />
        <Contact />
      </main>
      <footer className="foot"><span className="label">{person.name} · {person.year}</span><a className="label" href="#top">Torna su ↑</a></footer>
    </>
  );
}
