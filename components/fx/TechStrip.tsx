import Image from "next/image";
import { cloudinaryUrl } from "@/lib/data/profile";
import { skillGroups } from "@/lib/data/skills";

const tech = [...new Map(skillGroups.flatMap((g) => g.skills).filter((s) => s.icon).map((s) => [s.icon, s])).values()];

/** A moving strip of skill logos (idea from React Bits' Logo Loop, in plain CSS). Decoration; Skills lists the same. */
export function TechStrip() {
  return (
    <div className="tech-strip print:hidden">
      <div className="tech-window" aria-hidden>
        <div className="tech-track">
          {[0, 1].map((copy) => (
            <ul key={copy}>
              {tech.map((skill) => (
                <li key={skill.name}>
                  <span className="flex h-9 w-9 items-center justify-center rounded-md dark:bg-white">
                    <Image src={cloudinaryUrl(skill.icon!, 64)} alt="" width={28} height={28} unoptimized className="h-7 w-7 object-contain" />
                  </span>
                  {skill.name}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}
