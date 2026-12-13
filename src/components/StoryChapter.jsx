export default function StoryChapter({ id, title, text, tags, note }) {
  return (
    <section className="chapter" id={id}>
      <div className="panel">
        <h2>{title}</h2>
        <p>{text}</p>
        {tags && (
          <ul className="tags">
            {tags.map((t) => <li key={t}>{t}</li>)}
          </ul>
        )}
        {note && <p className="soon">{note}</p>}
      </div>
    </section>
  );
}
