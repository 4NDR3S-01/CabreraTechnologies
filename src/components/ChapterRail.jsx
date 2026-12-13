export default function ChapterRail({ items }) {
  return (
    <nav className="rail" aria-label="Secciones">
      <ol>
        {items.map((c) => (
          <li key={c.id}>
            <a href={`#${c.id}`} data-goto={c.id}><span>{c.label}</span></a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
