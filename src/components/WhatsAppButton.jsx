import WhatsAppIcon from "./WhatsAppIcon";
import { whatsappUrl } from "@/content/site";

// Botón flotante: siempre a mano durante todo el recorrido.
export default function WhatsAppButton() {
  return (
    <a className="wa-float" href={whatsappUrl()} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp">
      <WhatsAppIcon className="wa-float-icon" />
      <span className="wa-float-label">Escríbenos</span>
    </a>
  );
}
