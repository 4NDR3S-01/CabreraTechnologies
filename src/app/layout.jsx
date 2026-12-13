import { Montserrat, Instrument_Sans } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import { site } from "@/content/site";

// Montserrat es la tipografía del logotipo; Instrument Sans acompaña en el texto corrido.
const display = Montserrat({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata = {
  metadataBase: new URL(site.url),
  title: `${site.name} | Desarrollo de software, servidores y servicio técnico`,
  description: site.description,
  openGraph: {
    title: site.name,
    description: site.description,
    images: ["/brand/cabrera-icono-redes.png"],
    locale: "es_ES",
    type: "website",
  },
};

export const viewport = { themeColor: "#0F2341" };

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
