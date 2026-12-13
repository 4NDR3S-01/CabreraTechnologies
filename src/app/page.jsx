import SiteHeader from "@/components/SiteHeader";
import ChapterRail from "@/components/ChapterRail";
import Hero from "@/components/Hero";
import StoryChapter from "@/components/StoryChapter";
import ContactSection from "@/components/ContactSection";
import ScrollExperience from "@/components/ScrollExperience";
import Loader from "@/components/Loader";
import WhatsAppButton from "@/components/WhatsAppButton";
import { chapters } from "@/content/site";

const railItems = [
  { id: "inicio", label: "Inicio" },
  ...chapters.map(({ id, label }) => ({ id, label })),
  { id: "contacto", label: "Contacto" },
];

export default function Home() {
  return (
    <>
      <Loader />
      <canvas id="scene" aria-hidden="true" />
      <div className="veil" aria-hidden="true" />
      <SiteHeader />
      <ChapterRail items={railItems} />
      <main id="story">
        <Hero />
        {chapters.map((c) => <StoryChapter key={c.id} {...c} />)}
      </main>
      <ContactSection />
      <WhatsAppButton />
      <ScrollExperience />
    </>
  );
}
