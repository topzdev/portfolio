import { Icon } from "@/components/icons/Icons";
import { workProjects } from "@/lib/data/projects";

export function WorkSection() {
  return (
    <section id="work" className="section">
      <div className="wrap">
        <h2 className="section-title">Work</h2>
        <p className="mt-4 max-w-[38rem] text-lg text-ink-muted">
          Client and company products I’ve helped build.
        </p>
        <ul className="mt-12 border-b border-border">
          {workProjects.map((project) => (
            <li
              key={project.id}
              id={`project-${project.id}`}
              className="grid gap-x-12 gap-y-3 border-t border-border py-8 md:grid-cols-[1fr_1.35fr] md:py-10"
            >
              <div>
                <h3 className="text-[clamp(1.75rem,1.4rem+1.6vw,2.75rem)]">{project.title}</h3>
                <p className="mt-2 text-ink-muted">{project.kind}</p>
              </div>
              <div>
                <p className="max-w-[34rem] text-xl leading-snug">{project.description}</p>
                <p className="mt-4 font-semibold">{project.role}</p>
                <p className="mt-1 text-ink-muted">{project.stack.join(", ")}</p>
                {project.url ? (
                  <a href={project.url} target="_blank" rel="noopener noreferrer" className="link mt-3 inline-flex items-center gap-1">
                    Visit {project.title}
                    <Icon name="external" className="h-4 w-4" />
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
