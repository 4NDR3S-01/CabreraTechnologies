# Cabrera Technologies — sitio web

Página de una sola vista con un recorrido 3D que avanza con el scroll, como si la página fuera un video:
chip → desarrollo → servicio técnico → servidores → visión → contacto.

## Uso

```bash
npm install
npm run dev     # desarrollo en http://localhost:3000
npm run build   # compilación de producción
npm start       # sirve la compilación
```

Requiere Node.js 20.9 o superior.

## Estructura

```
assets/brand/          Kit de marca original (logos, íconos). No se publica; fuente de verdad.
public/brand/          Solo los archivos de marca que usa el sitio.
src/app/               Rutas de Next.js: layout, página, estilos, íconos, SEO (robots, sitemap, manifest).
src/components/        Secciones de la página y ScrollExperience (conecta scroll ↔ escena).
src/content/site.js    Textos, servicios y datos de contacto. Edita aquí el contenido.
src/scene/             Escena 3D (Three.js): createScene, texturas, colores y utilidades.
```

## Cómo funciona el efecto

`ScrollExperience` convierte la posición del scroll en un progreso `t` (0 a 5, uno por capítulo).
`createScene` dibuja toda la escena como función de `t`: bajar avanza la animación y subir la rebobina.
Lenis suaviza el scroll. Con "reducir movimiento" activado en el sistema, el suavizado se desactiva,
y si el navegador no tiene WebGL la página muestra el contenido sin la escena.

## Antes de publicar

- Confirmar dominio y correo reales en `src/content/site.js` (`url`, `email`).
- WhatsApp: `site.whatsapp` en `src/content/site.js` está en formato internacional (593 = Ecuador). Ajusta si el número es de otro país.

## Pantalla de carga

`Loader` aparece al instante y `ScrollExperience` muestra el progreso real: tipografías, motor 3D,
construcción de la escena y un ensayo del recorrido (`warmup`) que compila todos los materiales
antes del primer scroll para que no haya tirones.
