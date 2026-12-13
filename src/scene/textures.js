import * as THREE from "three";
import { rng } from "./math";

/* ------------------------------------------------------------------ */
/* Texturas dibujadas en canvas                                       */
/* ------------------------------------------------------------------ */

export function dieTexture(font) {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#0b1a33";
  g.fillRect(0, 0, 1024, 1024);
  // rejilla de silicio
  const r = rng(7);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const v = r();
      g.fillStyle = v > 0.82 ? "#1d3d66" : v > 0.55 ? "#142c4d" : "#10233f";
      g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
    }
  }
  // marco dorado
  g.strokeStyle = "#14b8c4";
  g.lineWidth = 10;
  g.strokeRect(40, 40, 944, 944);
  // ícono de marca (mismo trazado que IMAGENES/cabrera-icono.svg)
  g.save();
  g.translate(512 - 250, 470 - 250);
  g.scale(5, 5);
  g.lineCap = "round";
  g.strokeStyle = "#ffffff";
  g.lineWidth = 13;
  g.stroke(new Path2D("M 71.92 28.08 A 31 31 0 1 0 71.92 71.92"));
  g.strokeStyle = "#14b8c4";
  g.lineWidth = 6;
  g.stroke(new Path2D("M50 50 L82 50"));
  g.fillStyle = "#14b8c4";
  g.beginPath(); g.arc(50, 50, 9, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(84, 50, 6.5, 0, Math.PI * 2); g.fill();
  g.restore();
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.font = `800 70px ${font}`;
  g.fillText("CABRERA", 512, 830);
  g.fillStyle = "#14b8c4";
  g.font = `600 34px ${font}`;
  g.fillText("T E C H N O L O G I E S", 512, 890);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function screenTexture(font) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 680;
  const g = c.getContext("2d");
  g.fillStyle = "#081630";
  g.fillRect(0, 0, c.width, c.height);
  // barra superior
  g.fillStyle = "#0f2341";
  g.fillRect(0, 0, c.width, 54);
  ["#14b8c4", "#ffffff", "#5d7290"].forEach((col, i) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(32 + i * 30, 27, 9, 0, Math.PI * 2);
    g.fill();
  });
  g.fillStyle = "#ffffff";
  g.font = `600 24px ${font}`;
  g.fillText("cabrera-technologies / app", 140, 36);
  // líneas de código
  const r = rng(21);
  const cols = ["#14b8c4", "#7fdde4", "#ffffff", "#8a9bb5", "#8a9bb5"];
  for (let i = 0; i < 18; i++) {
    const y = 96 + i * 32;
    g.fillStyle = "#3a5578";
    g.font = "400 20px monospace";
    g.fillText(String(i + 1).padStart(2, " "), 22, y + 6);
    let x = 70 + (i % 5 === 0 ? 0 : (Math.floor(r() * 3) + 1) * 28);
    const n = 2 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const w = 40 + r() * 150;
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.globalAlpha = 0.85;
      g.fillRect(x, y - 8, w, 14);
      x += w + 14;
    }
    g.globalAlpha = 1;
  }
  // panel lateral con gráfica
  g.fillStyle = "#0f2341";
  g.fillRect(680, 84, 316, 560);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 4;
  g.beginPath();
  for (let i = 0; i <= 20; i++) {
    const x = 700 + i * 14;
    const y = 300 - Math.sin(i * 0.6) * 40 - i * 6;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
  g.fillStyle = "#14b8c4";
  for (let i = 0; i < 6; i++) g.fillRect(704 + i * 46, 600 - (40 + r() * 180), 30, 40 + r() * 180);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function phoneTexture(font) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#081630";
  g.fillRect(0, 0, 512, 1024);
  // barra de estado
  g.fillStyle = "#8a9bb5";
  g.fillRect(40, 40, 70, 14);
  g.fillRect(400, 40, 72, 14);
  // ícono de marca
  g.save();
  g.translate(256 - 120, 230 - 120);
  g.scale(2.4, 2.4);
  g.lineCap = "round";
  g.strokeStyle = "#ffffff";
  g.lineWidth = 13;
  g.stroke(new Path2D("M 71.92 28.08 A 31 31 0 1 0 71.92 71.92"));
  g.strokeStyle = "#14b8c4";
  g.lineWidth = 6;
  g.stroke(new Path2D("M50 50 L82 50"));
  g.fillStyle = "#14b8c4";
  g.beginPath(); g.arc(50, 50, 9, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(84, 50, 6.5, 0, Math.PI * 2); g.fill();
  g.restore();
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.font = `700 40px ${font}`;
  g.fillText("Equipo listo", 256, 440);
  g.fillStyle = "#14b8c4";
  g.font = `600 26px ${font}`;
  g.fillText("Diagnóstico completado", 256, 486);
  // tarjetas de estado
  const rows = [["Batería", 0.96], ["Pantalla", 1], ["Almacenamiento", 0.62]];
  rows.forEach(([label, v], i) => {
    const y = 560 + i * 130;
    g.fillStyle = "#0f2341";
    g.fillRect(40, y, 432, 100);
    g.fillStyle = "#a7b6cc";
    g.textAlign = "left";
    g.font = `600 24px ${font}`;
    g.fillText(label, 68, y + 40);
    g.fillStyle = "#1c3558";
    g.fillRect(68, y + 60, 376, 12);
    g.fillStyle = "#14b8c4";
    g.fillRect(68, y + 60, 376 * v, 12);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Ambiente de reflejos: cielo azul marino con una franja cian y dos "ventanas" de luz.
// 256×128 basta: solo da color y brillo a los reflejos del metal.
export function environmentTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, "#5d7290");
  sky.addColorStop(0.42, "#1d3a5c");
  sky.addColorStop(0.5, "#14b8c4");
  sky.addColorStop(0.56, "#0f2341");
  sky.addColorStop(1, "#050c1c");
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#ffffff";
  g.globalAlpha = 0.9;
  g.fillRect(40, 14, 46, 22);
  g.globalAlpha = 0.55;
  g.fillRect(160, 20, 60, 14);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
