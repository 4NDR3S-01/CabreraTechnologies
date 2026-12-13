"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { clamp01, range } from "@/scene/math";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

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

    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    html.classList.add("is-loading");

    const lenis = new Lenis({ lerp: reduced ? 1 : 0.1, smoothWheel: !reduced });
    lenis.stop();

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

    /* ---------- pantalla de carga ---------- */
    let target = 0;   // progreso real alcanzado (0–1)
    let shown = 0;    // progreso mostrado, que lo persigue con suavidad
    let finished = false;
    const setStep = (p, label) => {
      target = Math.max(target, p);
      if (label && stepEl) stepEl.textContent = label;
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      setStep(1, "Listo");
    };
    const safety = setTimeout(finish, 15000); // nunca dejar a nadie atrapado en la carga

    let exiting = false;
    const exitLoader = () => {
      exiting = true;
      setTimeout(() => {
        loader?.classList.add("is-done");
        html.classList.remove("is-loading");
        html.classList.add("is-entered");
        lenis.start();
        setTimeout(() => loader?.remove(), 1200);
      }, reduced ? 0 : 280);
    };

    /* ---------- bucle principal ---------- */
    let scene = null;
    let raf = 0;
    let alive = true;
    const start = performance.now();

    function frame(now) {
      lenis.raf(now);

      if (loader && !exiting) {
        // avanza por tiempo (no por fotograma) para que no se atrase en equipos lentos
        const dt = Math.min((now - (frame.last || now)) / 1000, 0.1);
        shown += (target - shown) * (reduced ? 1 : Math.min(1, dt * 7));
        if (target - shown < 0.002) shown = target;
        loader.style.setProperty("--p", shown.toFixed(4));
        if (pctEl) pctEl.textContent = `${Math.round(shown * 100)}%`;
        if (finished && shown >= 1) exitLoader();
      }

      const { t, local, y, vh } = progress();

      panels.forEach((p, i) => {
        const u = local[i];
        // entradas y salidas cortas: el texto pasa a la siguiente sección casi sin hueco
        const inn = i === 0 ? 1 : range(u, 0.03, 0.13);
        const out = i === 0 ? range(u, 0.36, 0.5) : range(u, 0.86, 0.96);
        const o = inn * (1 - out);
        const shift = (1 - inn) * 28 - out * 28;
        p.style.opacity = o.toFixed(3);
        p.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
        p.style.visibility = o < 0.01 ? "hidden" : "visible";
      });

      const inContact = contact && y + vh * 0.5 >= contact.offsetTop;
      const active = inContact ? chapters.length : Math.min(Math.floor(t + 0.02), chapters.length - 1);
      railLinks.forEach((a, i) => a.classList.toggle("is-active", i === active));

      mx += (tmx - mx) * 0.05;
      my += (tmy - my) * 0.05;
      if (scene && (!html.classList.contains("is-loading") || exiting)) {
        scene.render(t, (now - start) / 1000, mx, my);
      }
      frame.last = now;
      if (alive) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    (async () => {
      setStep(0.06, "Cargando tipografías");
      await document.fonts.ready;
      if (!alive) return;
      setStep(0.18, "Cargando el motor 3D");

      if (!hasWebGL()) {
        html.classList.add("no-webgl");
        finish();
        return;
      }
      try {
        const { createScene } = await import("@/scene/createScene");
        if (!alive) return;
        setStep(0.45, "Armando el circuito");
        await new Promise((r) => requestAnimationFrame(r));
        if (!alive) return;
        const font = getComputedStyle(html).getPropertyValue("--font-display").trim() || "sans-serif";
        const s = createScene(document.getElementById("scene"), { lowPower, font });
        setStep(0.58, "Preparando el recorrido");
        await s.warmup((k) => setStep(0.58 + k * 0.42));
        if (!alive) return;
        scene = s;
        html.classList.add("scene-ready");
      } catch (err) {
        console.error(err);
        html.classList.add("no-webgl");
      }
      finish();
    })();

    return () => {
      alive = false;
      clearTimeout(safety);
      cancelAnimationFrame(raf);
      lenis.destroy();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("click", onGoto);
    };
  }, []);

  return null;
}
