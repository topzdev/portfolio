import Image from "next/image";
import { Cover, coverColors } from "@/components/draft/Cover";
import styles from "@/components/draft/draft.module.css";
import { cloudinaryUrl, profile } from "@/lib/data/profile";
import { WORK_NOTE, sideProjects, workProjects } from "@/lib/data/projects";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({
    title: "Work",
    description: `Work and hobby projects by ${profile.name}, including ${workProjects.map((project) => project.title).join(", ")}.`,
    path: "/work",
  }),
  // Every project still says its result has to be added.
  robots: { index: false },
};

export default function WorkPage() {
  return (
    <>
      <section className={styles.workTop}>
        <div className="wrap grid items-end gap-x-16 gap-y-8 lg:grid-cols-[auto_minmax(0,1fr)]">
          <h1 className={styles.workTitle}>Work</h1>
          <ol className={styles.index}>
            {workProjects.map((project, i) => (
              <li key={project.id}>
                <a href={`#${project.id}`}>
                  <span>{i + 1}</span>
                  <span className="font-bold">{project.title}</span>
                  <span className="ml-auto whitespace-nowrap text-base">{project.kind}</span>
                </a>
              </li>
            ))}
          </ol>
          <p className="text-sm lg:col-start-2">{WORK_NOTE}</p>
        </div>
      </section>

      {workProjects.map((project) => (
        <section key={project.id} id={project.id} className={styles.band} style={coverColors[project.id]}>
          <div className={`wrap ${styles.bandGrid}`}>
            <Cover id={project.id} className={styles.bandArt} />
            <div className="reveal py-10 md:py-20">
              <h2 className={styles.title}>{project.title}</h2>
              <p className="mt-5 max-w-[30rem] text-2xl leading-snug">{project.description}</p>
              <dl className={styles.facts}>
                <div><dt>My role</dt><dd>{project.role}</dd></div>
                <div><dt>Built with</dt><dd>{project.stack.join(", ")}</dd></div>
                <div className={styles.missing}><dt>Result</dt><dd>Still to add: one true outcome from this project</dd></div>
              </dl>
            </div>
          </div>
        </section>
      ))}

      <section id="projects" className="section">
        <div className="wrap">
          <div className="reveal">
            <h2 className="section-title leading-none">Hobby Projects</h2>
            <p className="mt-4 max-w-[38rem] text-lg text-ink-muted">
              Things I built to learn, for school, or because I wanted them to exist.
            </p>
          </div>
          <ul className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-2">
            {sideProjects.map((project) => (
              <li key={project.id} className="reveal grid grid-cols-[7rem_minmax(0,1fr)] gap-5 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <span className="flex aspect-square items-end overflow-hidden rounded-xl" style={{ backgroundColor: project.backdrop }}>
                  {project.image ? (
                    <Image src={cloudinaryUrl(project.image, 400)} alt="" width={400} height={400} unoptimized className="h-full w-full object-cover object-[50%_35%]" />
                  ) : (
                    <span aria-hidden className="p-3 font-bold leading-tight text-white sm:text-xl">{project.title}</span>
                  )}
                </span>
                <div>
                  <h3 className="text-2xl">{project.title}</h3>
                  <p className="mt-1 text-ink-muted">{project.kind}</p>
                  <p className="mt-2">{project.description}</p>
                  {project.liveUrl || project.sourceUrl ? (
                    <a href={project.liveUrl ?? project.sourceUrl} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-block py-1">
                      {project.liveUrl ? "Open" : "See the code for"} {project.title}
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
