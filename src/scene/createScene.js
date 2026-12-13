import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { COLORS as C } from "./colors";
import { clamp01, smooth, range, lerp, rng } from "./math";
import { dieTexture, screenTexture, phoneTexture, environmentTexture } from "./textures";

/*
 * Toda la escena es una función pura del progreso `t` (0 → 5):
 *   0 chip · 1 pistas (desarrollo) · 2 laptop y celular (servicio técnico) · 3 servidores y seguridad · 4 globo (visión)
 * El scroll solo cambia `t`; nada depende del tiempo salvo pequeños destellos ambientales.
 */

/* ------------------------------------------------------------------ */
/* Construcción de la escena                                          */
/* ------------------------------------------------------------------ */

export function createScene(canvas, { lowPower = false, font = "sans-serif" } = {}) {
  // Sin antialias en el lienzo: con postproceso (bloom) se dibuja en un búfer intermedio,
  // así que el antialias del lienzo solo costaba rendimiento sin mejorar nada.
  // Tampoco se usa MSAA en ese búfer: medido en un equipo real, multiplicaba por 5
  // el tiempo de preparar cada sombreador (tirones de hasta 1 s en la carga).
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  const basePixelRatio = Math.min(window.devicePixelRatio, lowPower ? 1.25 : 1.75);
  let quality = { scale: 1, bloom: !lowPower };
  renderer.setPixelRatio(basePixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.maskDeep);
  scene.fog = new THREE.FogExp2(C.maskDeep, 0.028);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);

  // Reflejos para que el metal (pines, aluminio) se vea como metal. Se usa un ambiente
  // pintado en una textura diminuta: cuesta una fracción de generar una sala 3D (RoomEnvironment).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = environmentTexture();
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  scene.environmentIntensity = 0.55;
  envTex.dispose();
  pmrem.dispose();

  // luces
  scene.add(new THREE.HemisphereLight(0xd6e6ff, 0x050c1c, 0.9));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
  key.position.set(8, 18, 10);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x14b8c4, 1.3);
  rim.position.set(-12, 6, -20);
  scene.add(rim);

  const updaters = [];

  /* ---------- placa base y chip ---------- */
  const board = new THREE.Group();
  scene.add(board);

  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(70, 0.4, 82),
    new THREE.MeshStandardMaterial({ color: C.mask, roughness: 0.55, metalness: 0.1 })
  );
  pcb.position.set(0, -0.2, -16);
  board.add(pcb);

  // pistas: segmentos en ángulo recto que nacen en los pines del chip
  const segs = [];
  const r = rng(42);
  const pinCount = 14;
  const half = 2.2;
  const starts = [];
  for (let i = 0; i < pinCount; i++) {
    const o = -half + 0.25 + (i / (pinCount - 1)) * (half * 2 - 0.5);
    starts.push({ x: o, z: -half - 0.35, dx: 0, dz: -1 });
    starts.push({ x: o, z: half + 0.35, dx: 0, dz: 1 });
    starts.push({ x: -half - 0.35, z: o, dx: -1, dz: 0 });
    starts.push({ x: half + 0.35, z: o, dx: 1, dz: 0 });
  }
  starts.forEach((s, idx) => {
    let { x, z, dx, dz } = s;
    let dist = 0;
    const steps = 4 + Math.floor(r() * 5);
    // favorece las pistas que corren hacia el fondo (-z), por donde vuela la cámara
    const long = dz === -1 || r() > 0.55;
    for (let k = 0; k < steps; k++) {
      const len = (long ? 2.5 : 1.2) + r() * (long ? 7 : 3);
      const nx = x + dx * len;
      const nz = z + dz * len;
      if (nx < -33 || nx > 33 || nz < -54 || nz > 22) break;
      segs.push({ x1: x, z1: z, x2: nx, z2: nz, d0: dist, d1: dist + len, idx });
      dist += len;
      x = nx; z = nz;
      // giro de 90°; si va de frente al fondo, tiende a seguir hacia el fondo
      if (dz === -1 && r() < 0.5) { dx = r() < 0.5 ? -1 : 1; dz = 0; }
      else if (dx !== 0) { dz = r() < 0.75 ? -1 : 1; dx = 0; }
      else { dx = r() < 0.5 ? -1 : 1; dz = 0; }
    }
  });
  const maxDist = Math.max(...segs.map((s) => s.d1));

  const traceGeo = new THREE.BoxGeometry(1, 0.04, 1);
  const traceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.6 });
  const traces = new THREE.InstancedMesh(traceGeo, traceMat, segs.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  segs.forEach((s, i) => {
    const w = 0.13;
    const lx = Math.abs(s.x2 - s.x1) + w;
    const lz = Math.abs(s.z2 - s.z1) + w;
    v.set((s.x1 + s.x2) / 2, 0.02, (s.z1 + s.z2) / 2);
    sc.set(Math.max(lx, w), 1, Math.max(lz, w));
    m4.compose(v, q, sc);
    traces.setMatrixAt(i, m4);
    traces.setColorAt(i, new THREE.Color(C.copper));
  });
  board.add(traces);

  // vías (pads) al final de cada pista
  const viaGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16);
  const ends = segs.filter((s, i) => i === segs.length - 1 || segs[i + 1].idx !== s.idx);
  const vias = new THREE.InstancedMesh(viaGeo, new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.9, roughness: 0.25 }), ends.length);
  ends.forEach((s, i) => {
    m4.makeTranslation(s.x2, 0.03, s.z2);
    vias.setMatrixAt(i, m4);
  });
  board.add(vias);

  // paquetes de datos que recorren las pistas
  const packetCount = lowPower ? 40 : 90;
  const routes = [];
  const byIdx = new Map();
  segs.forEach((s) => { if (!byIdx.has(s.idx)) byIdx.set(s.idx, []); byIdx.get(s.idx).push(s); });
  const routeList = [...byIdx.values()].filter((l) => l.length > 2);
  for (let i = 0; i < packetCount; i++) routes.push({ path: routeList[Math.floor(r() * routeList.length)], off: r(), speed: 0.4 + r() * 0.8 });
  const packets = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.22, 0.12, 0.22),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(2.2), toneMapped: false }),
    packetCount
  );
  board.add(packets);

  // chip
  const chip = new THREE.Group();
  board.add(chip);
  const pkg = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.45, 4.4),
    new THREE.MeshStandardMaterial({ color: 0x15191a, roughness: 0.6, metalness: 0.3 })
  );
  pkg.position.y = 0.32;
  chip.add(pkg);
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 0.12, 3.3),
    [
      new THREE.MeshStandardMaterial({ color: 0x8e979c, metalness: 0.9, roughness: 0.3 }),
      new THREE.MeshStandardMaterial({ color: 0x8e979c, metalness: 0.9, roughness: 0.3 }),
      new THREE.MeshStandardMaterial({ map: dieTexture(font), roughness: 0.4, metalness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.0 }),
      new THREE.MeshStandardMaterial({ color: 0x8e979c }),
      new THREE.MeshStandardMaterial({ color: 0x8e979c, metalness: 0.9, roughness: 0.3 }),
      new THREE.MeshStandardMaterial({ color: 0x8e979c, metalness: 0.9, roughness: 0.3 }),
    ]
  );
  lid.position.y = 0.6;
  chip.add(lid);
  const dieMat = lid.material[2];
  dieMat.emissiveMap = dieMat.map;

  const pins = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.12, 0.08, 0.5),
    new THREE.MeshStandardMaterial({ color: C.gold, metalness: 1, roughness: 0.25 }),
    pinCount * 4
  );
  let pi = 0;
  starts.forEach((s) => {
    const rot = s.dx !== 0 ? Math.PI / 2 : 0;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    v.set(s.x - s.dx * 0.1, 0.12, s.z - s.dz * 0.1);
    m4.compose(v, q, sc.set(1, 1, 1));
    pins.setMatrixAt(pi++, m4);
  });
  chip.add(pins);

  // componentes pequeños (resistencias / condensadores) dispersos sobre la placa
  const smdCount = 160;
  const smd = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.5, 0.18, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x1d2422, roughness: 0.5, metalness: 0.4 }),
    smdCount
  );
  for (let i = 0; i < smdCount; i++) {
    const x = (r() - 0.5) * 60;
    const z = 15 - r() * 66;
    if (Math.abs(x) < 4 && Math.abs(z) < 4) { i--; continue; }
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() < 0.5 ? 0 : Math.PI / 2);
    m4.compose(v.set(x, 0.09, z), q, sc.set(1, 1, 1));
    smd.setMatrixAt(i, m4);
  }
  board.add(smd);

  const traceCol = new THREE.Color();
  const copper = new THREE.Color(C.copper);
  const hot = new THREE.Color(C.signal).multiplyScalar(2.6);
  updaters.push((t, time) => {
    // las pistas se encienden desde el chip hacia afuera entre t = 0.35 y 1.8
    const reveal = lerp(-2, maxDist + 4, range(t, 0.35, 1.8));
    const fade = 1 - range(t, 2.1, 2.6);
    segs.forEach((s, i) => {
      const k = clamp01((reveal - s.d0) / 3) * fade;
      traceCol.copy(copper).lerp(hot, k);
      traces.setColorAt(i, traceCol);
    });
    traces.instanceColor.needsUpdate = true;

    const pv = range(t, 0.7, 1.1) * (1 - range(t, 1.9, 2.3));
    routes.forEach((ro, i) => {
      const path = ro.path;
      const total = path[path.length - 1].d1;
      const d = (((time * ro.speed * 4 + ro.off * total) % total) + total) % total;
      const s = path.find((p) => d >= p.d0 && d <= p.d1) || path[0];
      const u = (d - s.d0) / (s.d1 - s.d0 || 1);
      const visible = pv > 0 && d < reveal;
      m4.compose(
        v.set(lerp(s.x1, s.x2, u), 0.12, lerp(s.z1, s.z2, u)),
        q.identity(),
        sc.setScalar(visible ? pv : 0.0001)
      );
      packets.setMatrixAt(i, m4);
    });
    packets.instanceMatrix.needsUpdate = true;

    dieMat.emissiveIntensity = 0.05 + range(t, 0.1, 0.6) * 0.35;
    chip.rotation.y = -range(t, 0, 0.8) * 0.35;
  });

  /* ---------- laptop ---------- */
  const laptop = new THREE.Group();
  laptop.position.set(-0.8, 0.6, -64);
  scene.add(laptop);

  const alu = new THREE.MeshStandardMaterial({ color: 0x9aa4a6, metalness: 0.85, roughness: 0.32 });
  const darkAlu = new THREE.MeshStandardMaterial({ color: 0x252b2a, metalness: 0.6, roughness: 0.45 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(7, 0.28, 4.8), alu);
  laptop.add(base);

  const mobo = new THREE.Group();
  const moboPlate = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.06, 2.4), new THREE.MeshStandardMaterial({ color: C.mask, roughness: 0.5 }));
  mobo.add(moboPlate);
  const cpu = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.9), new THREE.MeshStandardMaterial({ color: 0x8e979c, metalness: 0.9, roughness: 0.3 }));
  cpu.position.set(-0.8, 0.1, 0);
  mobo.add(cpu);
  for (let i = 0; i < 4; i++) {
    const ram = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 1.6), darkAlu);
    ram.position.set(1 + i * 0.4, 0.09, 0);
    mobo.add(ram);
  }
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24), darkAlu);
  fan.position.set(-2.3, 0.09, 0.2);
  mobo.add(fan);
  laptop.add(mobo);

  const battery = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 1.5), new THREE.MeshStandardMaterial({ color: 0x1b2321, roughness: 0.7 }));
  laptop.add(battery);

  const keyboard = new THREE.Group();
  const kbPlate = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.05, 2.6), darkAlu);
  keyboard.add(kbPlate);
  const keyCount = 14 * 5;
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.07, 0.36), new THREE.MeshStandardMaterial({ color: 0x111614, roughness: 0.6 }), keyCount);
  let ki = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 14; col++) {
      m4.makeTranslation(-2.95 + col * 0.454, 0.05, -0.95 + row * 0.47);
      keys.setMatrixAt(ki++, m4);
    }
  }
  keyboard.add(keys);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 1.2), new THREE.MeshStandardMaterial({ color: 0x7f898b, metalness: 0.7, roughness: 0.4 }));
  laptop.add(pad);

  laptop.add(keyboard);

  // tapa con pantalla: pivote en la bisagra trasera
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.3, -2.4);
  laptop.add(hinge);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(7, 0.16, 4.8), alu);
  lidMesh.position.set(0, 0.08, 2.4);
  hinge.add(lidMesh);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture(font), toneMapped: false });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 4.3), screenMat);
  screenMesh.rotation.x = Math.PI / 2; // mira hacia abajo cuando está cerrada
  screenMesh.position.set(0, -0.005, 2.4);
  hinge.add(screenMesh);
  const screenGlow = new THREE.PointLight(C.signal, 0, 12);
  screenGlow.position.set(0, 0, 3);
  hinge.add(screenGlow);

  // vista explosionada compacta: cada pieza sube en capas, como en un diagrama de reparación
  const parts = [
    { obj: base, from: [0, -1.6, 0], to: [0, 0, 0], rot: 0.05, a: 0.0 },
    { obj: battery, from: [0, -0.4, 1.7], to: [0, 0.18, 1.5], rot: -0.08, a: 0.1 },
    { obj: mobo, from: [0, 1.0, -1.1], to: [0, 0.18, -0.9], rot: 0.1, a: 0.0 },
    { obj: keyboard, from: [0, 2.3, -0.7], to: [0, 0.2, -0.6], rot: -0.06, a: 0.15 },
    { obj: pad, from: [0, 2.3, 2.1], to: [0, 0.155, 1.55], rot: 0.06, a: 0.2 },
    { obj: hinge, from: [0, 3.6, -2.8], to: [0, 0.3, -2.4], rot: 0, a: 0.25 },
  ];

  /* celular: se repara junto a la laptop */
  const phone = new THREE.Group();
  phone.position.set(2.6, 0, 4.6);
  phone.rotation.y = -0.5;
  laptop.add(phone);
  const glass = new THREE.MeshStandardMaterial({ color: 0x05080f, metalness: 0.2, roughness: 0.15 });
  const phoneBack = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 3.2), alu);
  const phoneBattery = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 1.9), new THREE.MeshStandardMaterial({ color: 0x1b2321, roughness: 0.7 }));
  const phoneBoard = new THREE.Group();
  const phoneBoardPlate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.04, 0.9), new THREE.MeshStandardMaterial({ color: C.mask, roughness: 0.5 }));
  const phoneChip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.4), new THREE.MeshStandardMaterial({ color: 0x8e979c, metalness: 0.9, roughness: 0.3, emissive: new THREE.Color(C.signal), emissiveIntensity: 0 }));
  phoneChip.position.y = 0.05;
  phoneBoard.add(phoneBoardPlate, phoneChip);
  const phoneFront = new THREE.Group();
  phoneFront.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 3.2), glass));
  const phoneScreenMat = new THREE.MeshBasicMaterial({ map: phoneTexture(font), toneMapped: false });
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 2.96), phoneScreenMat);
  phoneScreen.rotation.x = -Math.PI / 2;
  phoneScreen.position.y = 0.032;
  phoneFront.add(phoneScreen);
  phone.add(phoneBack, phoneBattery, phoneBoard, phoneFront);
  const phoneParts = [
    { obj: phoneBack, from: [0, -0.9, 0], to: [0, 0, 0], rot: 0.08 },
    { obj: phoneBattery, from: [0, 0.3, 0.5], to: [0, 0.07, 0.5], rot: -0.1 },
    { obj: phoneBoard, from: [0, 1.2, -0.9], to: [0, 0.07, -0.9], rot: 0.12 },
    { obj: phoneFront, from: [0, 2.3, 0], to: [0, 0.11, 0], rot: -0.06 },
  ];

  const cpuMat = cpu.material;
  cpuMat.emissive = new THREE.Color(C.signal);
  const scan = new THREE.Mesh(
    new THREE.TorusGeometry(4.6, 0.03, 8, 120),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(C.signal).multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: 0 })
  );
  scan.rotation.x = Math.PI / 2;
  laptop.add(scan);

  // servicio técnico: llega cerrada → se desarma → diagnóstico → se arma → se enciende
  updaters.push((t, time) => {
    const lp = (t - 1.8) / 1.0;
    const explode = range(lp, 0.08, 0.36) * (1 - range(lp, 0.5, 0.72));
    parts.forEach((p) => {
      const k = 1 - explode;
      p.obj.position.set(lerp(p.from[0], p.to[0], k), lerp(p.from[1], p.to[1], k), lerp(p.from[2], p.to[2], k));
      if (p.obj !== hinge) p.obj.rotation.z = (1 - k) * p.rot;
    });
    // escaneo de diagnóstico mientras está desarmada
    const diag = range(lp, 0.3, 0.38) * (1 - range(lp, 0.5, 0.56));
    scan.material.opacity = diag;
    scan.position.y = lerp(-2.2, 4.5, (lp - 0.3) / 0.26);
    cpuMat.emissiveIntensity = diag * (0.6 + 0.4 * Math.sin(time * 6));
    mobo.visible = battery.visible = explode > 0.02;
    phoneParts.forEach((p) => {
      const k = 1 - explode;
      p.obj.position.set(lerp(p.from[0], p.to[0], k), lerp(p.from[1], p.to[1], k), lerp(p.from[2], p.to[2], k));
      p.obj.rotation.z = (1 - k) * p.rot;
    });
    phoneBattery.visible = phoneBoard.visible = explode > 0.02;
    phoneChip.material.emissiveIntensity = cpuMat.emissiveIntensity;
    const open = range(lp, 0.74, 0.96);
    hinge.rotation.x = -open * THREE.MathUtils.degToRad(108);
    screenGlow.intensity = open * 6;
    screenMat.color.setScalar(0.15 + open * 1.05);
    phoneScreenMat.color.setScalar(0.08 + open * 1.0);
    laptop.rotation.y = lerp(0.9, -0.35, range(t, 1.5, 3.0));
    laptop.rotation.x = lerp(0.2, 0, range(t, 1.5, 2.4));
  });

  /* ---------- servidores, despliegue y red ---------- */
  const infra = new THREE.Group();
  infra.position.set(30, 0, -100);
  scene.add(infra);

  const rackMat = new THREE.MeshStandardMaterial({ color: 0x111c30, metalness: 0.6, roughness: 0.45 });
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x1a2a45, metalness: 0.7, roughness: 0.4 });
  const ledsPer = 22;
  const rackCount = 5;
  const leds = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.12, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    rackCount * ledsPer * 3
  );
  const racks = [];
  for (let i = 0; i < rackCount; i++) {
    const rack = new THREE.Group();
    rack.position.set((i - (rackCount - 1) / 2) * 2.4, 0, Math.abs(i - 2) * 0.8);
    rack.rotation.y = -(i - 2) * 0.12;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 6, 1.6), rackMat);
    body.position.y = 3;
    rack.add(body);
    for (let k = 0; k < ledsPer; k++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.02), slotMat);
      slot.position.set(0, 0.4 + k * 0.25, 0.81);
      rack.add(slot);
    }
    infra.add(rack);
    racks.push(rack);
  }
  infra.add(leds);
  const ledData = [];
  racks.forEach((rack, ri) => {
    for (let k = 0; k < ledsPer; k++) {
      for (let j = 0; j < 3; j++) {
        ledData.push({ rack, local: new THREE.Vector3(-0.6 + j * 0.18, 0.4 + k * 0.25, 0.83), seed: r(), order: ri * ledsPer + k });
      }
    }
  });

  // nodos de red: los usuarios que reciben el proyecto desplegado
  const nodeCount = 26;
  const nodes = [];
  for (let i = 0; i < nodeCount; i++) {
    const a = (i / nodeCount) * Math.PI * 2;
    const rr = 9 + r() * 4;
    nodes.push(new THREE.Vector3(Math.cos(a) * rr, 1 + r() * 7, Math.sin(a) * rr * 0.7));
  }
  const nodeMesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.22),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.6), toneMapped: false }),
    nodeCount
  );
  infra.add(nodeMesh);
  const linkPos = [];
  const linkEnds = [];
  nodes.forEach((n, i) => {
    const target = new THREE.Vector3((Math.floor(r() * rackCount) - 2) * 2.4, 2 + r() * 3, 0.8);
    linkPos.push(n.x, n.y, n.z, target.x, target.y, target.z);
    linkEnds.push([target, n]);
    const m = nodes[(i + 1) % nodeCount];
    linkPos.push(n.x, n.y, n.z, m.x, m.y, m.z);
  });
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute("position", new THREE.Float32BufferAttribute(linkPos, 3));
  const linkMat = new THREE.LineBasicMaterial({ color: C.signal, transparent: true, opacity: 0 });
  infra.add(new THREE.LineSegments(linkGeo, linkMat));

  // pulsos de despliegue: viajan del servidor a cada nodo
  const pulses = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.12, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(C.signal).multiplyScalar(2.6), toneMapped: false }),
    nodeCount
  );
  infra.add(pulses);

  // cúpula de protección
  const shieldMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.signal).multiplyScalar(1.4), wireframe: true, transparent: true, opacity: 0, toneMapped: false });
  const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(8.5, 2), shieldMat);
  shield.position.y = 2;
  infra.add(shield);

  // candado: la seguridad envuelve a los servidores
  const lock = new THREE.Group();
  lock.position.set(0, 7.1, 1.2);
  const lockMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.signal).multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: 0 });
  const lockBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 0.35), lockMat);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.12, 12, 32, Math.PI), lockMat);
  shackle.position.y = 0.58;
  const keyhole = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), new THREE.MeshBasicMaterial({ color: C.maskDeep }));
  keyhole.position.set(0, 0.05, 0.18);
  lock.add(lockBody, shackle, keyhole);
  infra.add(lock);

  const ledColA = new THREE.Color(C.signal).multiplyScalar(2);
  const ledColB = new THREE.Color(0xffffff).multiplyScalar(1.6);
  const ledOff = new THREE.Color(0x15253f);
  const eul = new THREE.Euler();

  updaters.push((t, time) => {
    const lp = (t - 2.75) / 1.15;
    const on = range(lp, 0.05, 0.6);
    racks.forEach((rack, i) => {
      rack.scale.set(1, Math.max(range(lp, i * 0.06, 0.3 + i * 0.06), 0.001), 1);
      rack.updateMatrix();
    });
    ledData.forEach((d, i) => {
      v.copy(d.local);
      v.y *= d.rack.scale.y;
      v.applyMatrix4(d.rack.matrix);
      m4.compose(v, d.rack.quaternion, sc.setScalar(d.rack.scale.y > 0.05 ? 1 : 0.0001));
      leds.setMatrixAt(i, m4);
      const lit = d.order / (rackCount * ledsPer) < on && Math.sin(time * (2 + d.seed * 6) + d.seed * 20) > -0.3;
      leds.setColorAt(i, lit ? (d.seed > 0.7 ? ledColB : ledColA) : ledOff);
    });
    leds.instanceMatrix.needsUpdate = true;
    leds.instanceColor.needsUpdate = true;

    const net = range(lp, 0.25, 0.6);
    nodes.forEach((n, i) => {
      m4.compose(n, q.setFromEuler(eul.set(time * 0.6 + i, time * 0.4, 0)), sc.setScalar(Math.max(net * (0.8 + 0.4 * Math.sin(time * 2 + i)), 0.0001)));
      nodeMesh.setMatrixAt(i, m4);
      const [from, to] = linkEnds[i];
      const u = (time * 0.5 + i * 0.137) % 1;
      v.copy(from).lerp(to, u);
      m4.compose(v, q.identity(), sc.setScalar(net > 0.5 ? 1 : 0.0001));
      pulses.setMatrixAt(i, m4);
    });
    nodeMesh.instanceMatrix.needsUpdate = true;
    pulses.instanceMatrix.needsUpdate = true;
    linkMat.opacity = net * 0.45;
    const sh = range(lp, 0.45, 0.7);
    shieldMat.opacity = sh * 0.5;
    lockMat.opacity = sh;
    lock.scale.setScalar(Math.max(sh, 0.001));
    shackle.position.y = 0.58 + (1 - range(lp, 0.75, 0.9)) * 0.35; // el candado se cierra
    lock.rotation.y = -infra.rotation.y + Math.sin(time * 0.8) * 0.15;
    shield.scale.setScalar(lerp(0.6, 1, sh));
    shield.rotation.y = t * 0.8;
    infra.rotation.y = lerp(0.5, -0.3, range(t, 2.6, 4));
  });

  /* ---------- globo ---------- */
  const world = new THREE.Group();
  world.position.set(0, 5, -142);
  scene.add(world);
  const R = 10;

  const dotCount = lowPower ? 2200 : 4200;
  const dotPos = new Float32Array(dotCount * 3);
  for (let i = 0; i < dotCount; i++) {
    const y = 1 - (i / (dotCount - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = i * Math.PI * (3 - Math.sqrt(5));
    dotPos.set([Math.cos(th) * rad * R, y * R, Math.sin(th) * rad * R], i * 3);
  }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute("position", new THREE.BufferAttribute(dotPos, 3));
  const dotMat = new THREE.PointsMaterial({ color: C.silk, size: 0.09, transparent: true, opacity: 0.0, sizeAttenuation: true });
  const globeDots = new THREE.Points(dotGeo, dotMat);
  world.add(globeDots);
  const core = new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 64, 48), new THREE.MeshStandardMaterial({ color: C.mask, roughness: 0.8, transparent: true, opacity: 0 }));
  world.add(core);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(R * 1.35, 0.025, 8, 200),
    new THREE.MeshBasicMaterial({ color: C.signal, transparent: true, opacity: 0 })
  );
  ring.rotation.x = Math.PI / 2.3;
  world.add(ring);

  const toVec = (lat, lon, rad = R) => {
    const phi = THREE.MathUtils.degToRad(90 - lat);
    const th = THREE.MathUtils.degToRad(lon + 180);
    return new THREE.Vector3(-rad * Math.sin(phi) * Math.cos(th), rad * Math.cos(phi), rad * Math.sin(phi) * Math.sin(th));
  };
  // rutas comerciales entre grandes centros tecnológicos (ilustrativas)
  const cities = {
    bogota: [4.7, -74.1], miami: [25.8, -80.2], mexico: [19.4, -99.1], madrid: [40.4, -3.7],
    shenzhen: [22.5, 114.1], saopaulo: [-23.5, -46.6], sanfrancisco: [37.8, -122.4], tokyo: [35.7, 139.7],
    dubai: [25.2, 55.3], santiago: [-33.4, -70.6], berlin: [52.5, 13.4], lima: [-12.0, -77.0],
  };
  const pairs = [
    ["bogota", "miami"], ["bogota", "madrid"], ["miami", "shenzhen"], ["mexico", "sanfrancisco"],
    ["saopaulo", "madrid"], ["shenzhen", "tokyo"], ["madrid", "dubai"], ["dubai", "shenzhen"],
    ["santiago", "lima"], ["lima", "bogota"], ["berlin", "madrid"], ["sanfrancisco", "tokyo"],
    ["miami", "mexico"], ["saopaulo", "bogota"], ["berlin", "dubai"],
  ];
  const arcs = pairs.map(([a, b], i) => {
    const p1 = toVec(...cities[a]);
    const p2 = toVec(...cities[b]);
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    const lift = R + p1.distanceTo(p2) * 0.45;
    mid.setLength(lift);
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    const geo = new THREE.TubeGeometry(curve, 64, 0.045, 6, false);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.signal).multiplyScalar(2.2), toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    geo.setDrawRange(0, 0);
    world.add(mesh);
    return { mesh, geo, total: geo.index.count, delay: i / pairs.length };
  });
  const cityDots = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(2), toneMapped: false }),
    Object.keys(cities).length
  );
  Object.values(cities).forEach((c, i) => {
    m4.makeTranslation(toVec(c[0], c[1], R * 1.005));
    cityDots.setMatrixAt(i, m4);
  });
  world.add(cityDots);

  updaters.push((t, time) => {
    const lp = (t - 3.7) / 1.2;
    const g = range(lp, 0.0, 0.35);
    dotMat.opacity = g * 0.75;
    core.material.opacity = g * 0.92;
    ring.material.opacity = range(lp, 0.3, 0.6) * 0.6;
    cityDots.scale.setScalar(Math.max(range(lp, 0.25, 0.45), 0.001));
    arcs.forEach((a) => {
      const k = range(lp, 0.3 + a.delay * 0.4, 0.55 + a.delay * 0.4);
      a.geo.setDrawRange(0, Math.floor((a.total * k) / 3) * 3);
    });
    world.rotation.y = 2.25 + t * 0.35 + time * 0.02;
    ring.rotation.z = time * 0.05;
  });

  /* ---------- polvo flotante para dar profundidad ---------- */
  const dustCount = lowPower ? 600 : 1400;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos.set([(r() - 0.5) * 120, r() * 40 - 4, 20 - r() * 200], i * 3);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: C.signal, size: 0.08, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(dust);
  updaters.push((t, time) => { dust.position.y = Math.sin(time * 0.2) * 0.4; });

  /* ------------------------------------------------------------------ */
  /* Recorrido de cámara                                                */
  /* ------------------------------------------------------------------ */
  const K = [
    // t,   posición,              objetivo
    [0.0, [3.5, 14, 10.5], [0, 0, 0]],
    [0.5, [1.2, 7.5, 5.5], [0, 0.4, 0]],
    [1.0, [0, 8, 1], [0, 0, -12]],
    [1.5, [-2.5, 6.5, -9], [0, 0, -25]],
    [2.0, [0, 6, -47], [0.4, 1.0, -64]],
    [2.6, [5, 6.2, -49], [0.4, 1.2, -64]],
    [2.85, [3, 5.4, -50], [0.4, 1.6, -64]],
    [3.0, [20, 6.5, -82], [30, 3.2, -100]],
    [3.55, [36, 7, -84], [30, 3.2, -100]],
    [3.82, [24, 12, -82], [28, 4, -100]],
    [4.05, [6, 7, -108], [0, 5, -142]],
    [4.6, [-3, 5, -110], [0, 5, -142]],
    [5.0, [0, 5.5, -111], [0, 5, -142]],
  ].map(([tt, p, o]) => ({ t: tt, p: new THREE.Vector3(...p), o: new THREE.Vector3(...o) }));

  const cr = (p0, p1, p2, p3, u, out) => {
    const u2 = u * u, u3 = u2 * u;
    return out.set(0, 0, 0)
      .addScaledVector(p0, -0.5 * u3 + u2 - 0.5 * u)
      .addScaledVector(p1, 1.5 * u3 - 2.5 * u2 + 1)
      .addScaledVector(p2, -1.5 * u3 + 2 * u2 + 0.5 * u)
      .addScaledVector(p3, 0.5 * u3 - 0.5 * u2);
  };
  const camPos = new THREE.Vector3();
  const camTgt = new THREE.Vector3();
  function placeCamera(t, mx, my) {
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1].t) i++;
    const a = K[Math.max(i - 1, 0)], b = K[i], c = K[i + 1], d = K[Math.min(i + 2, K.length - 1)];
    const u = clamp01((t - b.t) / (c.t - b.t));
    cr(a.p, b.p, c.p, d.p, u, camPos);
    cr(a.o, b.o, c.o, d.o, u, camTgt);
    camera.position.copy(camPos);
    camera.position.x += mx * 0.6;
    camera.position.y += my * 0.35;
    camera.lookAt(camTgt);
  }

  /* ------------------------------------------------------------------ */
  /* Render                                                             */
  /* ------------------------------------------------------------------ */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.75, 0.55, 0.82);
  composer.addPass(bloom);
  bloom.enabled = quality.bloom;
  composer.addPass(new OutputPass());

  // Se mide el propio lienzo (alto estable, 100lvh): ocultar o mostrar la barra del
  // navegador en el celular no cambia su tamaño, así que la escena no salta.
  let lastSize = "";
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const key = `${w}x${h}x${quality.scale}x${quality.bloom}`;
    if (key === lastSize) return;
    lastSize = key;
    renderer.setPixelRatio(basePixelRatio * quality.scale);
    composer.setPixelRatio(basePixelRatio * quality.scale);
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    // en pantallas verticales abrimos el ángulo para que quepa el objeto
    const portrait = w / h < 0.8;
    camera.fov = portrait ? 66 : 42;
    // el texto vive a la izquierda (o abajo en móvil): corremos el encuadre para no taparlo
    if (portrait) camera.setViewOffset(w, h, 0, h * 0.16, w, h);
    else camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  function render(t, time, mx = 0, my = 0) {
    updaters.forEach((fn) => fn(t, time));
    placeCamera(t, mx, my);
    composer.render();
  }

  // Ensaya el recorrido sin mostrarlo: la GPU compila cada material y sombreador
  // antes del primer scroll, así no hay tirones al llegar a cada escena.
  async function warmup(onProgress = () => {}) {
    const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

    // 1) Compilación en paralelo (KHR_parallel_shader_compile): no congela la página.
    //    Se compila contra el búfer del compositor, que es donde se dibuja de verdad
    //    (dibujar en pantalla usa otra variante de cada sombreador), y con todos los
    //    objetos visibles, incluidas las piezas que al inicio están ocultas.
    if (renderer.compileAsync) {
      const hidden = [];
      scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
      const prevTarget = renderer.getRenderTarget();
      renderer.setRenderTarget(composer.readBuffer);
      try {
        await renderer.compileAsync(scene, camera);
      } finally {
        renderer.setRenderTarget(prevTarget);
        hidden.forEach((o) => (o.visible = false));
      }
    }
    onProgress(0.6);

    // 2) Ensayo del recorrido: sube texturas y prepara los pases de brillo.
    const samples = [0, 1.3, 2.25, 2.7, 3.4, 4.4];
    for (let i = 0; i < samples.length; i++) {
      render(samples[i], i * 0.3);
      await frame();
      onProgress(0.6 + (0.4 * (i + 1)) / samples.length);
    }
    render(0, 0);
  }

  // Calidad ajustable en caliente (la usa el ajuste automático según los FPS del equipo).
  function setQuality(next) {
    quality = { ...quality, ...next };
    bloom.enabled = quality.bloom;
    resize();
  }

  return { render, warmup, setQuality, getQuality: () => ({ ...quality }) };
}
