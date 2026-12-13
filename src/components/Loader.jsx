// Pantalla de carga. Se renderiza en el servidor para aparecer al instante;
// ScrollExperience actualiza el progreso real y la retira cuando todo está listo.
export default function Loader() {
  return (
    <div className="loader" id="loader" role="status" aria-live="polite">
      <div className="loader-inner">
        <svg className="loader-mark" viewBox="-4 -4 108 108" aria-hidden="true">
          <path className="lm-arc" d="M 71.92 28.08 A 31 31 0 1 0 71.92 71.92" pathLength="1" />
          <line className="lm-trace" x1="50" y1="50" x2="82" y2="50" pathLength="1" />
          <circle className="lm-core" cx="50" cy="50" r="9" />
          <circle className="lm-pad" cx="84" cy="50" r="6.5" />
        </svg>

        <div className="loader-track" aria-hidden="true">
          <span className="loader-fill" />
          <span className="loader-spark" />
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
