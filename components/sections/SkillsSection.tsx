"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { cloudinaryUrl } from "@/lib/data/profile";
import { projectsUsing } from "@/lib/data/projects";
import { skillGroups } from "@/lib/data/skills";
import { cn } from "@/lib/utils";

export function SkillsSection() {
  const [selected, setSelected] = useState("React");
  const used = projectsUsing(selected);
  const total = used.work.length + used.side.length;
  const result = useRef<HTMLDivElement>(null);

  const pick = (name: string) => {
    setSelected(name);
    // In one column the result sits under all the tools, so bring it into view once it has its new height.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => result.current?.scrollIntoView({ block: "nearest" }));
    }
  };

  return (
    <section id="skills" className="section bg-sky">
      <div className="wrap">
        <div className="reveal">
          <h2 className="section-title">Skills</h2>
          <p className="mt-4 max-w-[38rem] text-lg text-ink-muted">
            Pick a tool to see where I’ve used it.
          </p>
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
          <div className="space-y-8">
            {skillGroups.map((group) => (
              <div key={group.label} className="keys">
                <h3 className="text-lg">{group.label}</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {group.skills.map((skill) => {
                    const active = skill.name === selected;
                    return (
                      <li key={skill.name}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => pick(skill.name)}
                          className={cn(
                            "flex min-h-11 items-center gap-2 rounded-xl border px-3.5 font-medium transition-colors",
                            active
                              ? "border-action bg-action text-on-action"
                              : "border-transparent bg-surface hover:border-action",
                          )}
                        >
                          {skill.icon ? (
                            <span className={cn("flex h-6 w-6 items-center justify-center rounded-md", active ? "bg-white" : "dark:bg-white")}>
                              <Image src={cloudinaryUrl(skill.icon, 64)} alt="" width={20} height={20} unoptimized style={{ width: "auto", height: "auto", maxWidth: 20, maxHeight: 20 }} />
                            </span>
                          ) : null}
                          {skill.name}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div ref={result} aria-live="polite" className="scroll-mb-24 scroll-mt-20 lg:sticky lg:top-28 lg:self-start">
            <h3 className="text-4xl">{selected}</h3>
            <p className="mt-2 text-ink-muted">
              {total === 0
                ? "Part of my toolkit, but not tied to a project on this page."
                : `Used on ${total} ${total === 1 ? "project" : "projects"} here`}
            </p>
            <ul className="mt-6 space-y-4">
              {[...used.work, ...used.side].map((project) => (
                <li key={project.id}>
                  <a
                    href={used.work.some((p) => p.id === project.id) ? `#project-${project.id}` : "#hobby"}
                    className="link text-lg"
                  >
                    {project.title}
                  </a>
                  <span className="block text-ink-muted">{project.kind}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
