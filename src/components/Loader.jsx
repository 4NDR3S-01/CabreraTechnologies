// Pantalla de carga. Se renderiza en el servidor para aparecer al instante;
// ScrollExperience actualiza el progreso real y la retira cuando todo está listo.
//
// Todo lo que se mueve aquí (barra, chispa, brillo, destello, salida) usa solo
// transform y opacity: el navegador lo anima en el compositor, así que sigue fluido
// aunque el hilo principal esté ocupado construyendo la escena 3D.
export default function Loader() {
  return (
    <div className="loader" id="loader" role="status" aria-live="polite">
      <div className="loader-inner">
        <div className="loader-mark-wrap">
          <span className="loader-glow" aria-hidden="true" />
          <svg className="loader-mark" viewBox="-4 -4 108 108" aria-hidden="true">
            <path className="lm-arc" d="M 71.92 28.08 A 31 31 0 1 0 71.92 71.92" pathLength="1" />
            <line className="lm-trace" x1="50" y1="50" x2="82" y2="50" pathLength="1" />
            <circle className="lm-core" cx="50" cy="50" r="9" />
            <circle className="lm-pad" cx="84" cy="50" r="6.5" />
          </svg>
        </div>

        <div className="loader-track" aria-hidden="true">
          <span className="loader-fill" id="loader-fill" />
          <span className="loader-runner" id="loader-runner">
            <span className="loader-spark" />
          </span>
        </div>

        <p className="loader-status">
          <span className="loader-step" id="loader-step">Encendiendo el chip</span>
          <span className="loader-pct" id="loader-pct">0%</span>
        </p>
      </div>
      <noscript>
        <style>{".loader{display:none}"}</style>
      </noscript>
    </div>
  );
}
