import { projects } from '../../data/site';
import { SectionHead } from './SectionHead';
import { ProjectCase } from './ProjectCase';

/* Versione base: casi in evidenza e altri progetti, ognuno con il proprio anchor. Lo scaffale DVD arriva dopo la revisione. */
export function Projects() {
  const feat = projects.filter((p) => p.featured);
  const rest = projects.filter((p) => !p.featured);
  return (
    <section className="sec" id="progetti" aria-labelledby="progetti-h">
      <div id="progetti-h"><SectionHead n="04" label="Progetti" title="Progetti in evidenza" sub="Casi ITS, prototipi e proposte: obiettivi dichiarati, non risultati osservati" /></div>
      {feat.map((p) => <ProjectCase key={p.id} p={p} n={projects.indexOf(p) + 1} />)}
      <h3 className="sec__h3">Altri progetti</h3>
      <div className="more">
        {rest.map((p) => <ProjectCase key={p.id} p={p} n={projects.indexOf(p) + 1} />)}
      </div>
    </section>
  );
}
