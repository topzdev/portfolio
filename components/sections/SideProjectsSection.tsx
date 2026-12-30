"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/icons/Icons";
import { cloudinaryUrl } from "@/lib/data/profile";
import { sideProjects, type SideProject } from "@/lib/data/projects";
import { pictureUrl } from "@/lib/pictureUrl";
import { cn, prefersReducedMotion } from "@/lib/utils";

/** The middle 4:5 of a project's picture, which is all a card shows: 304 wide on a normal screen, more on phones and sharp screens. scripts/render-collage.mjs cuts our own. */
const cut = (image: string, width: number) => cloudinaryUrl(image.replace(".webp", `-${width}.webp`), width).replace("c_limit", "c_fill,ar_4:5,g_center");

/** Without a `width` it is as big as a card. */
function Shot({ project, width, className }: { project: SideProject; width?: number; className?: string }) {
  if (!project.image) {
    return (
      <span className={cn("flex items-end p-6 text-3xl font-bold leading-none tracking-tight text-white", className)}>
        {project.title}
      </span>
    );
  }
  const look = cn("object-cover object-[50%_35%]", className);
  if (!width) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img loading="lazy" decoding="async" srcSet={[304, 532, 608].map((w) => `${cut(project.image!, w)} ${w}w`).join(", ")} sizes="304px" src={cut(project.image, 608)} alt="" width={304} height={380} className={look} />;
  }
  return (
    <Image
      src={cloudinaryUrl(project.image, width)}
      alt=""
      width={600}
      height={616}
      unoptimized
      className={look}
    />
  );
}

/** The popup's screenshots: one large, and a button for each to swap it. */
function Gallery({ project }: { project: SideProject & { shots: NonNullable<SideProject["shots"]> } }) {
  const [at, setAt] = useState(0);
  const { src, alt } = project.shots[at];
  return (
    <div className="min-w-0 p-3 sm:p-4" style={{ backgroundColor: project.backdrop }}>
      {/* The box is limited, not the picture, so a short window keeps the round corners. */}
      <div className="morph-shot mx-auto overflow-hidden rounded-xl" style={{ maxWidth: project.wide ? "calc(50dvh * 16 / 9)" : "calc(50dvh * 16 / 10)" }}>
        {/* Lazy, so a closed popup's picture is not fetched. */}
        <Image src={pictureUrl(src)} alt={alt} width={1440} height={900} unoptimized className={cn("w-full object-contain", project.wide ? "aspect-video" : "aspect-[16/10]")} />
      </div>
      {project.shots.length > 1 ? (
        <div className="mt-3 flex justify-center gap-1.5 p-1 sm:gap-2">
          {project.shots.map((shot, i) => (
            <button
              key={shot.src}
              type="button"
              onClick={() => setAt(i)}
              aria-label={`Screenshot ${i + 1}: ${shot.alt}`}
              aria-pressed={i === at}
              className="w-full min-w-0 max-w-20 overflow-hidden rounded-md opacity-60 outline-white aria-pressed:opacity-100 aria-pressed:outline-2"
            >
              <Image src={pictureUrl(shot.src)} alt="" width={80} height={50} unoptimized className="aspect-[16/10] w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Opens or closes a card's popup. The card grows into it and shrinks back where the browser has view transitions. */
function toggle(card: HTMLLIElement) {
  const dialog = card.querySelector("dialog")!;
  const change = () => (dialog.open ? dialog.close() : dialog.showModal());
  if (!document.startViewTransition || prefersReducedMotion()) return change();
  // Only one card at a time may carry the transition names in globals.css.
  card.parentElement?.querySelector("[data-morph]")?.removeAttribute("data-morph");
  card.setAttribute("data-morph", "");
  dialog.scrollTop = 0; // the picture has to be in view to shrink back
  document.startViewTransition(change);
}

// aria-disabled and not disabled, so the keyboard keeps its place at either end.
const arrow =
  "flex h-12 w-12 items-center justify-center rounded-full border border-ink/25 transition-colors hover:border-ink aria-disabled:cursor-default aria-disabled:border-border aria-disabled:text-ink-muted/50";

export function SideProjectsSection() {
  const rowRef = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const measure = () =>
      setEnds({ start: row.scrollLeft < 8, end: row.scrollLeft + row.clientWidth > row.scrollWidth - 8 });
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    row.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, []);

  /** Moves by the whole cards that fit, at least one. */
  const turn = (direction: 1 | -1) => {
    const row = rowRef.current;
    const card = row?.firstElementChild;
    if (!row || !card) return;
    const step = card.getBoundingClientRect().width + 20;
    row.scrollBy({
      left: direction * step * Math.max(1, Math.floor(row.clientWidth / step) - 1),
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  return (
    <div id="hobby" className="scroll-mt-20 overflow-clip pb-20 pt-16 md:pb-28 md:pt-24">
      <div className="reveal wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h3 className="text-3xl md:text-4xl">Hobby Projects</h3>
          <p className="mt-3 max-w-[38rem] text-lg text-ink-muted">
            Things I built to learn, for school, or because I wanted them to exist. Pick one to look closer.
          </p>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={() => turn(-1)} aria-disabled={ends.start} aria-label="Earlier hobby projects" className={arrow}>
            <Icon name="left" />
          </button>
          <button type="button" onClick={() => turn(1)} aria-disabled={ends.end} aria-label="More hobby projects" className={arrow}>
            <Icon name="right" />
          </button>
        </div>
      </div>

      <ul
        ref={rowRef}
        className="deal-hand mt-8 flex snap-x gap-5 overflow-x-auto overflow-y-hidden py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          paddingInline: "max(1.25rem, calc((100vw - 72rem) / 2 + 2rem))",
          scrollPaddingInline: "max(1.25rem, calc((100vw - 72rem) / 2 + 2rem))",
        }}
      >
        {sideProjects.map((project, index) => (
          <li key={project.id} className="deal w-[min(78vw,19rem)] shrink-0 snap-start" style={{ "--i": Math.min(index, 4) } as CSSProperties}>
            <button
              type="button"
              onClick={(event) => toggle(event.currentTarget.closest("li")!)}
              aria-haspopup="dialog"
              className="morph-card group block w-full rounded-2xl text-left"
            >
              <span className="morph-shot block overflow-hidden rounded-2xl" style={{ backgroundColor: project.backdrop }}>
                {/* A collage is two columns of screens, so it is drawn twice, half each, and the halves slide apart on hover. */}
                {project.image && !project.image.endsWith(".svg") ? (
                  <span className="card-screens">
                    <Shot project={project} className="aspect-[4/5] w-full" />
                    <Shot project={project} className="absolute inset-0 h-full w-full" />
                  </span>
                ) : (
                  <Shot
                    project={project}
                    className="aspect-[4/5] w-full transition-transform duration-500 ease-out-soft group-hover:scale-[1.04]"
                  />
                )}
              </span>
              <span className="mt-4 block text-xl font-bold tracking-tight group-hover:text-link">{project.title}</span>
              <span className="block text-ink-muted">{project.kind}</span>
            </button>
            {/* One per project and always rendered, so its text and links are in the server HTML. */}
            <dialog
              aria-labelledby={`project-${project.id}-title`}
              onClick={(event) => {
                if (event.target === event.currentTarget) toggle(event.currentTarget.closest("li")!);
              }}
              onCancel={(event) => {
                event.preventDefault();
                toggle(event.currentTarget.closest("li")!);
              }}
              className="m-auto max-h-[92dvh] w-[min(94vw,60rem)] overflow-y-auto overscroll-contain rounded-3xl bg-surface p-0 text-ink"
            >
              <div className={cn("grid", !project.shots && "md:grid-cols-[1.1fr_1fr]")}>
                {project.shots ? <Gallery project={{ ...project, shots: project.shots }} /> : <div
                  className="morph-shot overflow-hidden rounded-t-3xl bg-cover bg-[50%_35%] md:rounded-l-3xl md:rounded-tr-none"
                  style={{
                    backgroundColor: project.backdrop,
                    // The card's image is already loaded, so it fills in for the larger one.
                    backgroundImage: project.image ? `url(${cloudinaryUrl(project.image, 700)})` : undefined,
                  }}
                >
                  <Shot project={project} width={1200} className="h-52 w-full md:h-full md:min-h-[32rem]" />
                </div>}
                <div className="flex flex-col p-6 sm:p-9">
                  <button
                    type="button"
                    onClick={(event) => toggle(event.currentTarget.closest("li")!)}
                    aria-label="Close"
                    className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center self-end rounded-full hover:bg-sky"
                  >
                    <Icon name="close" />
                  </button>
                  <h3 id={`project-${project.id}-title`} className="mt-2 text-4xl">{project.title}</h3>
                  <p className="mt-2 text-ink-muted">{project.kind}</p>
                  <p className="mt-6 text-lg">{project.description}</p>
                  {project.stack.length ? (
                    <p className="mt-6">
                      <span className="font-semibold">Built with</span> {project.stack.join(", ")}
                    </p>
                  ) : null}
                  <div className="mt-8 flex flex-wrap gap-3">
                    {project.liveUrl ? (
                      <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Open site</a>
                    ) : null}
                    {project.sourceUrl ? (
                      <a href={project.sourceUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">See the code</a>
                    ) : null}
                  </div>
                </div>
              </div>
            </dialog>
          </li>
        ))}
      </ul>
    </div>
  );
}
