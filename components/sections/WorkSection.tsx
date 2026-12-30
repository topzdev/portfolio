"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Cover, coverColors } from "@/components/draft/Cover";
import { WORK_NOTE, workProjects } from "@/lib/data/projects";
import { cn } from "@/lib/utils";

export function WorkSection() {
  const popup = useRef<HTMLDivElement>(null);
  const [row, setRow] = useState(0);
  const [shown, setShown] = useState(false);

  /** Beside the pointer, on whichever side has room, and never off the screen or under the header. */
  const follow = (event: PointerEvent, index: number) => {
    const box = popup.current;
    if (!box || event.pointerType !== "mouse") return;
    const { offsetWidth: w, offsetHeight: h } = box;
    const x = event.clientX + 28 + w > window.innerWidth - 16 ? event.clientX - 28 - w : event.clientX + 28;
    const y = Math.max(80, Math.min(event.clientY - h / 2, window.innerHeight - h - 16));
    box.style.translate = `${x}px ${y}px`;
    setRow(index);
    setShown(true);
  };

  return (
    <div id="work" className="scroll-mt-20 pt-12 md:pt-16">
      <div className="wrap">
        <div className="reveal">
          <h3 className="text-3xl md:text-4xl">Work</h3>
          <p className="mt-3 max-w-[38rem] text-lg text-ink-muted">
            Client and company products I’ve helped build.
          </p>
          <p className="mt-2 text-sm text-ink-muted">{WORK_NOTE}</p>
        </div>

        {/* Comes before the list: the covers share clip-path ids, and the first one on the page has to be rendered. */}
        <div
          ref={popup}
          aria-hidden
          className={cn(
            "pointer-events-none fixed left-0 top-0 z-20 aspect-[4/3] w-80 overflow-hidden rounded-3xl shadow-2xl ring-1 ring-black/10 ease-out-soft dark:ring-white/15 lg:w-88",
            shown
              ? "scale-100 opacity-100 transition-[translate,scale,opacity] duration-300 motion-reduce:transition-none"
              : "scale-90 opacity-0 transition-[scale,opacity] duration-200 motion-reduce:transition-none",
          )}
        >
          <div
            className="h-full transition-transform duration-500 ease-out-soft motion-reduce:transition-none"
            style={{ transform: `translateY(-${row * 100}%)` }}
          >
            {workProjects.map((project) => (
              <div key={project.id} className="h-full bg-(--case) p-5" style={coverColors[project.id]}>
                <Cover id={project.id} className="h-full w-full" />
              </div>
            ))}
          </div>
        </div>

        <ul data-each className="mt-8 border-b border-border" onPointerLeave={() => setShown(false)}>
          {workProjects.map((project, index) => (
            <li
              key={project.id}
              id={`project-${project.id}`}
              onPointerMove={(event) => follow(event, index)}
              className="grid scroll-mt-20 gap-x-12 gap-y-3 border-t border-border py-8 md:grid-cols-[1fr_1.35fr] md:py-10"
            >
              <div>
                {/* No hover on touch screens, so the picture sits in the row. */}
                <div className="mb-5 aspect-[2/1] rounded-2xl bg-(--case) p-3 pointer-fine:hidden" style={coverColors[project.id]}>
                  <Cover id={project.id} className="h-full w-full" />
                </div>
                <h4 className={cn("text-[clamp(1.5rem,1.3rem+0.8vw,2rem)] font-bold leading-tight tracking-tight transition-colors", shown && row === index && "text-link")}>{project.title}</h4>
                <p className="mt-2 text-ink-muted">{project.kind}</p>
              </div>
              <div>
                <p className="max-w-[34rem] text-xl leading-snug">{project.description}</p>
                <p className="mt-4 font-semibold">{project.role}</p>
                <p className="mt-1 text-ink-muted">{project.stack.join(", ")}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
