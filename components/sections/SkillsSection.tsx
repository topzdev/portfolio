"use client";

import Image from "next/image";
import { useState } from "react";
import { cloudinaryUrl } from "@/lib/data/profile";
import { projectsUsing } from "@/lib/data/projects";
import { skillGroups } from "@/lib/data/skills";
import { cn } from "@/lib/utils";

export function SkillsSection() {
  const [selected, setSelected] = useState("React");
  const used = projectsUsing(selected);
  const total = used.work.length + used.side.length;

  return (
    <section id="skills" className="section bg-sky">
      <div className="wrap">
        <h2 className="section-title">Skills</h2>
        <p className="mt-4 max-w-[38rem] text-lg text-ink-muted">
          Pick a tool to see where I’ve used it.
        </p>

        <div className="mt-12 grid gap-12 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
          <div className="space-y-8">
            {skillGroups.map((group) => (
              <div key={group.label}>
                <h3 className="text-lg">{group.label}</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {group.skills.map((skill) => {
                    const active = skill.name === selected;
                    return (
                      <li key={skill.name}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelected(skill.name)}
                          className={cn(
                            "flex min-h-11 items-center gap-2 rounded-xl border px-3.5 font-medium transition-colors",
                            active
                              ? "border-action bg-action text-white"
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

          <div aria-live="polite" className="lg:sticky lg:top-28 lg:self-start">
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
                    href={used.work.some((p) => p.id === project.id) ? `#project-${project.id}` : "#projects"}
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
