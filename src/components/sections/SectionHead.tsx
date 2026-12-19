export function SectionHead({ n, label, title, sub }: { n: string; label: string; title: React.ReactNode; sub?: string }) {
  return (
    <div className="shead" data-enter>
      <p className="label"><span className="acc">{n}</span> / {label}</p>
      <h2 tabIndex={-1} data-scene-title>{title}</h2>
      {sub && <p className="shead__sub">{sub}</p>}
    </div>
  );
}
