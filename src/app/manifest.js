import { site } from "@/content/site";

export default function manifest() {
  return {
    name: site.name,
    short_name: "Cabrera",
    description: site.description,
    start_url: "/",
    display: "standalone",
    background_color: "#07132a",
    theme_color: "#0f2341",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
