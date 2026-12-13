import Image from "next/image";

export default function SiteHeader() {
  return (
    <header className="top">
      <a className="brand" href="#inicio" data-goto="inicio" aria-label="Cabrera Technologies, ir al inicio">
        <Image src="/brand/cabrera-logo-horizontal-blanco.svg" alt="" width={196} height={61} priority unoptimized />
      </a>
      <a className="top-cta" href="#contacto" data-goto="contacto">Contactar</a>
    </header>
  );
}
