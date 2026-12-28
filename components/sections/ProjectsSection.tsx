import { SideProjectsSection } from "@/components/sections/SideProjectsSection";
import { WorkSection } from "@/components/sections/WorkSection";

/** Work first, then hobby projects. Each group keeps its own anchor: #work and #hobby. */
export function ProjectsSection() {
  return (
    <section id="projects" className="pt-14 md:pt-24">
      <h2 className="reveal wrap section-title">Projects</h2>
      <WorkSection />
      <SideProjectsSection />
    </section>
  );
}
