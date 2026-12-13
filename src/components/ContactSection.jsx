import Image from "next/image";
import { site, services, whatsappUrl } from "@/content/site";
import WhatsAppIcon from "./WhatsAppIcon";

export default function ContactSection() {
  const mail = `mailto:${site.email}?subject=${encodeURIComponent("Quiero cotizar un proyecto")}`;
  return (
    <section className="contact" id="contacto">
      <div className="contact-inner">
        <div className="contact-head">
          <h2>Cuéntanos qué necesitas</h2>
          <p>Una app, un servidor que configurar o un celular que no enciende. Escríbenos por WhatsApp y te respondemos con una propuesta.</p>
          <div className="actions">
            <a className="btn btn--wa" href={whatsappUrl()} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon className="btn-icon" />
              Escribir por WhatsApp
            </a>
            <a className="btn btn--line" href={mail}>Escribir un correo</a>
          </div>
        </div>

        <div className="areas">
          <h3>Lo que hacemos hoy</h3>
          <div className="areas-grid">
            {services.map((group) => (
              <div key={group.title}>
                <h4>{group.title}</h4>
                <ul>
                  {group.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
      <footer className="foot">
        <Image src="/brand/cabrera-icono-blanco.svg" alt="" width={28} height={28} unoptimized />
        <span>© {new Date().getFullYear()} {site.name}</span>
      </footer>
    </section>
  );
}
