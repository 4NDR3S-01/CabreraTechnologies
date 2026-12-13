/*
 * Contenido del sitio. Edita aquí textos, servicios y datos de contacto:
 * los componentes solo se encargan de mostrarlos.
 */

export const site = {
  name: "Cabrera Technologies",
  // TODO: confirmar el dominio y el correo reales antes de publicar.
  url: "https://cabreratechnologies.com",
  email: "contacto@cabreratechnologies.com",
  // WhatsApp en formato internacional, sin "+" ni espacios (Ecuador 593 + 995666087).
  whatsapp: "593995666087",
  whatsappMessage: "Hola Cabrera Technologies, quiero información sobre sus servicios.",
  description:
    "Desarrollamos software a medida, apps móviles, plataformas web y videojuegos; configuramos, desplegamos y protegemos servidores; y reparamos y mantenemos computadoras, laptops y celulares.",
};

// Cada capítulo corresponde a una escena del recorrido 3D, en el mismo orden.
export const chapters = [
  {
    id: "desarrollo",
    label: "Desarrollo",
    title: "Desarrollamos tu software",
    text: "Sistemas a medida, aplicaciones móviles, plataformas web y videojuegos. Con inteligencia artificial automatizamos el trabajo repetitivo para que tu equipo se dedique a lo importante.",
    tags: ["Software y sistemas", "Apps móviles", "Plataformas web", "Videojuegos", "IA y automatización"],
  },
  {
    id: "servicio-tecnico",
    label: "Servicio técnico",
    title: "Reparamos y mantenemos tus equipos",
    text: "Computadoras, laptops o celulares: abrimos el equipo, encontramos la falla y te lo devolvemos funcionando. También hacemos mantenimiento preventivo y te damos soporte técnico cuando algo deja de funcionar.",
    tags: ["Diagnóstico de fallas", "Computadoras y laptops", "Celulares", "Mantenimiento preventivo", "Soporte técnico"],
  },
  {
    id: "servidores",
    label: "Servidores",
    title: "Lo ponemos en línea y lo protegemos",
    text: "Configuramos servidores, levantamos tus proyectos y los desplegamos para tus usuarios. Después los cuidamos: cerramos accesos innecesarios, ciframos las conexiones y hacemos copias de seguridad.",
    tags: ["Configuración de servidores", "Despliegue de proyectos", "Dominios y hosting", "Ciberseguridad", "Copias de seguridad"],
  },
  {
    id: "vision",
    label: "Visión",
    title: "Hacia dónde vamos",
    text: "Hoy desarrollamos software, lo ponemos en línea, lo protegemos y cuidamos tus equipos. Mañana queremos ser una compañía tecnológica reconocida en todo el mundo, con productos propios y presencia en nuevos mercados.",
    note: "Próximamente: venta de equipos y componentes, e importación y exportación de tecnología.",
  },
];

export const services = [
  {
    title: "Desarrollo",
    items: [
      "Software y sistemas informáticos a medida",
      "Aplicaciones móviles",
      "Plataformas web",
      "Videojuegos",
      "Inteligencia artificial y automatización",
    ],
  },
  {
    title: "Servidores y seguridad",
    items: [
      "Configuración y administración de servidores",
      "Despliegue y puesta en línea de proyectos",
      "Dominios, hosting y nube",
      "Ciberseguridad: protección de servidores, certificados SSL y control de accesos",
      "Monitoreo, copias de seguridad y actualizaciones",
    ],
  },
  {
    title: "Servicio técnico",
    items: [
      "Diagnóstico y reparación de computadoras",
      "Reparación de laptops",
      "Reparación de celulares: pantalla, batería, puerto de carga y software",
      "Mantenimiento preventivo y correctivo",
      "Soporte técnico y servicios informáticos",
    ],
  },
];

export const whatsappUrl = (text = site.whatsappMessage) =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
