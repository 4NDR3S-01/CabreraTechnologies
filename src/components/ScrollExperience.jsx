"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { clamp01, range } from "@/scene/math";

// Cede el turno al navegador: deja pintar un cuadro antes de seguir con trabajo pesado.
const breathe = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
// Misma curva que la transición CSS de la barra (cubic-bezier(.22,1,.36,1)), aproximada.
const easeOut = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4);
const BAR_MS = 850;

/*
 * Conecta el scroll con la escena 3D. Cada capítulo (.chapter) aporta una unidad
 * de progreso: t = índice del capítulo + avance dentro de él. La escena se dibuja
 * como función de `t`, así que bajar avanza la "película" y subir la rebobina.
 *
 * También dirige la pantalla de carga: muestra el progreso real (tipografías,
 * motor 3D, escena, ensayo del recorrido) y la retira cuando todo está listo.
 */
export default function ScrollExperience() {
  useEffect(() => {
    const html = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowPower = window.innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4;
    const chapters = [...document.querySelectorAll(".chapter")];
    const panels = chapters.map((c) => c.querySelector(".panel"));
    const railLinks = [...document.querySelectorAll(".rail a")];
    const contact = document.getElementById("contacto");
    const loader = document.getElementById("loader");
    const stepEl = document.getElementById("loader-step");
    const pctEl = document.getElementById("loader-pct");
    const fillEl = document.getElementById("loader-fill");
    const runnerEl = document.getElementById("loader-runner");

    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    html.classList.add("is-loading");

    const lenis = new Lenis({ lerp: reduced ? 1 : 0.1, smoothWheel: !reduced });
    lenis.stop();

    /* ---------- alto de pantalla suavizado ----------
       En el celular la barra del navegador cambia el alto visible de golpe al ocultarse o
       aparecer. Los paneles de texto siguen ese alto con una curva suave (~300 ms) en
       lugar de brincar. Si cambia el ancho (giro o ventana nueva), se ajusta al instante. */
    let viewH = window.innerHeight;
    let viewW = window.innerWidth;
    const setViewH = (v) => html.style.setProperty("--view-h", `${v.toFixed(1)}px`);
    setViewH(viewH);
    const followViewport = () => {
      const target = window.innerHeight;
      if (window.innerWidth !== viewW || reduced) {
        viewW = window.innerWidth;
        if (viewH !== target) { viewH = target; setViewH(viewH); }
        return;
      }
      const d = target - viewH;
      if (d === 0) return;
      viewH = Math.abs(d) < 0.5 ? target : viewH + d * 0.16;
      setViewH(viewH);
    };

    /* ---------- progreso de scroll ---------- */
    let bounds = [];
    const measure = () => {
      bounds = chapters.map((c) => ({ top: c.offsetTop, h: c.offsetHeight }));
    };
    measure();
    window.addEventListener("resize", measure);

    // El progreso avanza durante TODA la altura de cada capítulo: no hay tramos de scroll
    // en los que la escena se quede quieta. El último termina justo cuando asoma el contacto.
    const progress = () => {
      const y = window.scrollY;
      const vh = window.innerHeight;
      let t = 0;
      const last = bounds.length - 1;
      const local = bounds.map((b, i) => {
        const u = (y - b.top) / (i === last ? b.h - vh : b.h);
        if (y >= b.top) t = Math.min(i + clamp01(u), chapters.length);
        return u;
      });
      return { t, local, y, vh };
    };

    const onGoto = (e) => {
      const a = e.target.closest("[data-goto]");
      if (!a || html.classList.contains("is-loading")) return;
      const el = document.getElementById(a.dataset.goto);
      if (!el) return;
      e.preventDefault();
      // en un capítulo, saltamos al momento en que su texto ya es visible
      const offset = el.classList.contains("chapter") && el.id !== "inicio" ? el.offsetHeight * 0.3 : 0;
      lenis.scrollTo(el.offsetTop + offset, { duration: reduced ? 0 : 2.2 });
    };
    document.addEventListener("click", onGoto);

    let mx = 0, my = 0, tmx = 0, tmy = 0;
    const onMove = (e) => {
      if (reduced) return;
      tmx = (e.clientX / window.innerWidth - 0.5) * 2;
      tmy = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove);

    /* ---------- pantalla de carga ----------
       La barra la anima el compositor (transición CSS de transform): aquí solo se le da
       el destino. El porcentaje sigue la misma curva para que ambos vayan a la par. */
    let target = 0;
    let from = 0;
    let changedAt = performance.now();
    let finished = false;
    const shownAt = (now) => from + (target - from) * easeOut((now - changedAt) / BAR_MS);

    let pendingLabel = null;
    let swapTimer = 0;
    const swapLabel = (label) => {
      if (!stepEl || label === (pendingLabel ?? stepEl.textContent)) return;
      pendingLabel = label;
      if (reduced) { stepEl.textContent = label; return; }
      stepEl.classList.add("is-swapping");
      clearTimeout(swapTimer);
      swapTimer = setTimeout(() => {
        stepEl.textContent = pendingLabel;
        stepEl.classList.remove("is-swapping");
      }, 180);
    };

    const setStep = (p, label) => {
      if (p > target) {
        const now = performance.now();
        from = shownAt(now);
        target = p;
        changedAt = now;
        if (fillEl) fillEl.style.transform = `scaleX(${p})`;
        if (runnerEl) runnerEl.style.transform = `translateX(${(p * 100).toFixed(2)}%)`;
      }
      if (label) swapLabel(label);
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      setStep(1, "Listo");
    };
    const safety = setTimeout(finish, 15000); // nunca dejar a nadie atrapado en la carga

    let exiting = false;
    let curtainMoving = false;
    let loaderGone = false;
    const exitLoader = () => {
      exiting = true;
      setTimeout(() => {
        loader?.classList.add("is-done");
        html.classList.remove("is-loading");
        html.classList.add("is-entered");
        lenis.start();
        setTimeout(() => {
          loader?.remove();
          loaderGone = true;
          curtainMoving = false;
        }, 1150);
      }, reduced ? 0 : 320);
    };

    /* ---------- bucle principal ---------- */
    let scene = null;
    let raf = 0;
    let alive = true;
    const start = performance.now();

    function frame(now) {
      lenis.raf(now);
      followViewport();

      if (loader && !exiting) {
        const shown = reduced ? target : shownAt(now);
        if (pctEl) pctEl.textContent = `${Math.round(shown * 100)}%`;
        if (finished && now - changedAt >= (reduced ? 0 : BAR_MS)) exitLoader();
      }

      const { t, local, y, vh } = progress();

      panels.forEach((p, i) => {
        const u = local[i];
        const h = bounds[i].h;
        // Tramos de entrada y salida (en fracción del capítulo). Durante esos tramos el
        // texto se desplaza exactamente lo mismo que el scroll (1:1): sube con el dedo o la
        // rueda como parte de la página, y en medio se queda quieto mientras corre la escena.
        const [ia, ib] = i === 0 ? [-1, -1] : [0.03, 0.13];
        const [oa, ob] = i === 0 ? [0.36, 0.5] : [0.86, 0.96];
        const linIn = i === 0 ? 1 : clamp01((u - ia) / (ib - ia));
        const linOut = clamp01((u - oa) / (ob - oa));
        const shift = (1 - linIn) * (ib - ia) * h - linOut * (ob - oa) * h;
        // la opacidad sí lleva curva suave, y aparece un poco antes de llegar a su sitio
        const o = (i === 0 ? 1 : range(linIn, 0, 0.75)) * (1 - range(linOut, 0.25, 1));
        p.style.opacity = o.toFixed(3);
        p.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
        p.style.visibility = o < 0.01 ? "hidden" : "visible";
      });

      const inContact = contact && y + vh * 0.5 >= contact.offsetTop;
      const active = inContact ? chapters.length : Math.min(Math.floor(t + 0.02), chapters.length - 1);
      railLinks.forEach((a, i) => a.classList.toggle("is-active", i === active));

      mx += (tmx - mx) * 0.05;
      my += (tmy - my) * 0.05;
      // Mientras sube la cortina la escena se ve quieta: se dibuja una sola vez y se deja
      // todo el rendimiento a la animación de salida. Luego vuelve a dibujarse cada cuadro.
      if (scene && !curtainMoving && (!html.classList.contains("is-loading") || exiting)) {
        scene.render(t, (now - start) / 1000, mx, my);
        if (exiting && !loaderGone) curtainMoving = true;
      }
      if (alive) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    (async () => {
      // El motor 3D se descarga en paralelo desde ya; el trabajo pesado (armar la escena,
      // compilar sombreadores) espera a que el logo termine de dibujarse para no trabarlo.
      const engine = import("@/scene/createScene");
      const introDone = new Promise((r) => setTimeout(r, reduced ? 0 : Math.max(0, 1450 - performance.now())));

      setStep(0.08, "Cargando tipografías");
      await document.fonts.ready;
      if (!alive) return;
      setStep(0.2, "Cargando el motor 3D");
      try {
        const { createScene } = await engine;
        setStep(0.38, "Cargando el motor 3D");
        await introDone;
        if (!alive) return;
        setStep(0.46, "Armando el circuito");
        await breathe();
        if (!alive) return;
        const font = getComputedStyle(html).getPropertyValue("--font-display").trim() || "sans-serif";
        const s = createScene(document.getElementById("scene"), { lowPower, font });
        setStep(0.6, "Preparando el recorrido");
        await breathe();
        await s.warmup((k) => setStep(0.6 + k * 0.4));
        if (!alive) return;
        scene = s;
        html.classList.add("scene-ready");
      } catch (err) {
        // sin WebGL (o si algo falla) la página sigue funcionando sin la escena
        console.error(err);
        html.classList.add("no-webgl");
      }
      finish();
    })();

    return () => {
      alive = false;
      clearTimeout(safety);
      clearTimeout(swapTimer);
      cancelAnimationFrame(raf);
      lenis.destroy();
      window.removeEventListener("resize", measure);
      html.style.removeProperty("--view-h");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("click", onGoto);
    };
  }, []);

  return null;
}
