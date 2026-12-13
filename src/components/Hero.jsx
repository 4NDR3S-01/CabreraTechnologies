// Contorno limpio: engorda la silueta de la letra y le resta la letra original.
// Así solo queda el borde exterior, sin las líneas cruzadas que deja -webkit-text-stroke.
function OutlineFilter() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      {[["ct-outline", 1.6], ["ct-outline-sm", 0.85]].map(([id, radius]) => (
        <filter key={id} id={id} x="-5%" y="-10%" width="110%" height="120%">
          <feMorphology in="SourceAlpha" operator="dilate" radius={radius} result="thick" />
          <feComposite in="thick" in2="SourceAlpha" operator="out" result="ring" />
          <feFlood floodColor="#14b8c4" />
          <feComposite in2="ring" operator="in" />
        </filter>
      ))}
    </svg>
  );
}

export default function Hero() {
  return (
    <section className="chapter chapter--hero" id="inicio">
      <OutlineFilter />
      <div className="panel">
        <h1 className="hero-title">
          <span className="hero-line">Cabrera</span>
          <span className="hero-line hero-line--outline">Technologies</span>
        </h1>
        <p className="lead">
          Desarrollamos software a la medida de tu negocio, lo ponemos en línea y reparamos tus computadoras y celulares.
        </p>
        <p className="scroll-hint" aria-hidden="true"><span className="hint-bar" />Desliza para entrar al chip</p>
      </div>
    </section>
  );
}
