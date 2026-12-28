import { PadGame } from "@/components/hobbies/PadGame";
import { PcBuild } from "@/components/hobbies/PcBuild";
import { TripPicker } from "@/components/hobbies/TripPicker";

export function HobbiesSection() {
  return (
    <section id="hobbies" className="section">
      <div className="wrap">
        <h2 className="section-title">Off work</h2>
        <p className="mt-4 max-w-[38rem] text-lg text-ink-muted">
          I play games, build PCs and get outdoors when I can. Have a go at all three.
        </p>
        <div className="mt-12 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
          <PcBuild />
          <div className="lg:row-span-2"><TripPicker /></div>
          <PadGame />
        </div>
      </div>
    </section>
  );
}
