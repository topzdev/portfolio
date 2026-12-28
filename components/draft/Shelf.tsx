"use client";

import Link from "next/link";
import { useState } from "react";
import { Cover, coverColors } from "@/components/draft/Cover";
import styles from "@/components/draft/draft.module.css";
import { workProjects } from "@/lib/data/projects";

/** The four work projects as game cases. One is always pulled out to show its front. */
export function Shelf() {
  const [openId, setOpenId] = useState(workProjects[0].id);

  return (
    <div className={styles.shelf}>
      <ul className={styles.cases}>
        {workProjects.map((project, i) => {
          const open = project.id === openId;
          return (
            <li key={project.id} className={styles.case} data-open={open} style={coverColors[project.id]}>
              <h3 className={styles.spine}>
                <button type="button" aria-expanded={open} aria-controls={`case-${project.id}`} onClick={() => setOpenId(project.id)}>
                  <span aria-hidden>{i + 1}</span>
                  <span>{project.title}</span>
                </button>
              </h3>
              <div id={`case-${project.id}`} inert={!open} className={styles.front}>
                <div>
                  <div className={styles.frontInner}>
                    <Cover id={project.id} className={styles.frontArt} />
                    <div className={styles.frontText}>
                      <p className="max-w-[26rem] text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{project.description}</p>
                      <Link href={`/work#${project.id}`} className={`btn ${styles.bandButton}`}>
                        Look inside<span className="sr-only"> {project.title}</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
