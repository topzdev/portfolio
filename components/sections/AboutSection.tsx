import Image from "next/image";
import { awards, education, jobs } from "@/lib/data/career";
import { cloudinaryUrl, profile } from "@/lib/data/profile";

export function AboutSection() {
  return (
    <section id="about" className="section">
      <div className="wrap">
        <div className="grid items-end gap-10 border-b border-border md:grid-cols-[1.4fr_1fr] md:gap-16">
          <div className="self-center pb-4 md:pb-16">
            <h2 className="section-title">About me</h2>
            {profile.bio.map((paragraph) => (
              <p key={paragraph} className="mt-6 max-w-[36rem] text-lg sm:text-xl">{paragraph}</p>
            ))}
          </div>
          <Image
            src={cloudinaryUrl(profile.portraitPath, 900)}
            alt="Christian in a tan blazer, red shirt and round glasses"
            width={900}
            height={1292}
            unoptimized
            className="mx-auto max-h-[30rem] w-auto object-contain object-bottom"
          />
        </div>

        <div className="mt-14 grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <div>
            <h3 className="text-2xl">Experience</h3>
            <ol className="mt-6 space-y-10">
              {jobs.map((job) => (
                <li key={job.company}>
                  <h4 className="text-xl font-bold tracking-tight">{job.title}</h4>
                  <p className="text-ink-muted">{job.company}, {job.period}</p>
                  <ul className="mt-3 max-w-[38rem] list-disc space-y-1.5 pl-5 marker:text-primary">
                    {job.points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
          <div className="space-y-12">
            <div>
              <h3 className="text-2xl">Education</h3>
              <ul className="mt-6 space-y-5">
                {education.map((item) => (
                  <li key={item.title}>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-ink-muted">{item.place}, {item.period}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-2xl">Awards</h3>
              <ul className="mt-6 space-y-5">
                {awards.map((award) => (
                  <li key={award.title}>
                    <p className="font-semibold">{award.title}</p>
                    <p className="text-ink-muted">{award.from}, {award.year}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
