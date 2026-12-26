"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Icon } from "@/components/icons/Icons";
import { cloudinaryUrl } from "@/lib/data/profile";
import { sideProjects, type SideProject } from "@/lib/data/projects";
import { cn } from "@/lib/utils";

function Shot({ project, width, className }: { project: SideProject; width: number; className?: string }) {
  if (!project.image) {
    return (
      <span className={cn("flex items-end p-6 text-3xl font-bold leading-none tracking-tight text-white", className)}>
        {project.title}
      </span>
    );
  }
  return (
    <Image
      src={cloudinaryUrl(project.image, width)}
      alt=""
      width={600}
      height={616}
      unoptimized
      className={cn("object-cover object-[50%_35%]", className)}
    />
  );
}

export function SideProjectsSection() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<SideProject | null>(null);

  const show = (project: SideProject) => {
    setOpen(project);
    dialogRef.current?.showModal();
  };

  return (
    <section id="projects" className="overflow-hidden pb-20 md:pb-28">
      <div className="wrap">
        <h2 className="section-title">Side projects</h2>
        <p className="mt-4 max-w-[38rem] text-lg text-ink-muted">
          Things I built to learn, for school, or because I wanted them to exist. Pick one to look closer.
        </p>
      </div>

      <ul
        className="mt-10 flex snap-x gap-5 overflow-x-auto pb-6 [scrollbar-width:thin]"
        style={{
          paddingInline: "max(1.25rem, calc((100vw - 72rem) / 2 + 2rem))",
          scrollPaddingInline: "max(1.25rem, calc((100vw - 72rem) / 2 + 2rem))",
        }}
      >
        {sideProjects.map((project) => (
          <li key={project.id} className="w-[min(78vw,19rem)] shrink-0 snap-start">
            <button type="button" onClick={() => show(project)} className="group block w-full rounded-2xl text-left">
              <span className="block overflow-hidden rounded-2xl" style={{ backgroundColor: project.backdrop }}>
                <Shot
                  project={project}
                  width={700}
                  className="aspect-[4/5] w-full transition-transform duration-500 ease-out-soft group-hover:scale-[1.04]"
                />
              </span>
              <span className="mt-4 block text-xl font-bold tracking-tight group-hover:text-link">{project.title}</span>
              <span className="block text-ink-muted">{project.kind}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-labelledby="project-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-auto max-h-[92dvh] w-[min(94vw,60rem)] overflow-y-auto overscroll-contain rounded-3xl bg-surface p-0 text-ink"
      >
        {open ? (
          <div className="grid md:grid-cols-[1.1fr_1fr]">
            <div
              className="bg-cover bg-[50%_35%]"
              style={{
                backgroundColor: open.backdrop,
                // The card's image is already loaded, so it fills in for the larger one.
                backgroundImage: open.image ? `url(${cloudinaryUrl(open.image, 700)})` : undefined,
              }}
            >
              <Shot project={open} width={1200} className="h-52 w-full md:h-full md:min-h-[32rem]" />
            </div>
            <div className="flex flex-col p-6 sm:p-9">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close"
                className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center self-end rounded-full hover:bg-sky"
              >
                <Icon name="close" />
              </button>
              <h3 id="project-title" className="mt-2 text-4xl">{open.title}</h3>
              <p className="mt-2 text-ink-muted">{open.kind}</p>
              <p className="mt-6 text-lg">{open.description}</p>
              {open.stack.length ? (
                <p className="mt-6">
                  <span className="font-semibold">Built with</span> {open.stack.join(", ")}
                </p>
              ) : null}
              <div className="mt-8 flex flex-wrap gap-3">
                {open.liveUrl ? (
                  <a href={open.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Open site</a>
                ) : null}
                {open.sourceUrl ? (
                  <a href={open.sourceUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">See the code</a>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
