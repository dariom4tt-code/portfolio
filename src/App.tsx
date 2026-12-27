import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Profile } from './components/sections/Profile';
import { Darioflix } from './components/sections/Darioflix';
import { Notebook } from './components/sections/Notebook';
import { VideoSection } from './components/sections/VideoSection';
import { Projects } from './components/sections/Projects';
import { CvScene, Contact } from './components/sections/CvContact';
import { Stage, Rail } from './scenes/Stage';
import { TvIntro } from './components/TvIntro';
import { ScrollCue } from './components/ScrollCue';

export default function App() {
  return (
    <>
      <a className="skip" href="#profilo">Vai al contenuto</a>
      <Header />
      <main>
        <Stage>
          <Hero />
          <Profile />
          <Darioflix />
          <Notebook />
          <VideoSection />
          <Projects />
          <CvScene />
          <Contact />
        </Stage>
      </main>
      <Rail />
      <ScrollCue />
      <TvIntro />
    </>
  );
}
