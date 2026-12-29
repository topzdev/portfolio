import { CountUp } from "@/components/fx/CountUp";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Hold } from "@/components/layout/Hold";
import { PhotoMap } from "@/components/photos/PhotoMap";
import { hobbies } from "@/lib/data/hobbies";
import { nextTrips, now, story, tripNumbers } from "@/lib/data/me";
import { profile } from "@/lib/data/profile";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Me",
  description: `Travel photos by ${profile.name} on a map of the Philippines: tap a place to see what it looked like.`,
  path: "/me",
});

export default function MePage() {
  return (
    <>
      <Header />
      <Hold>
      <main id="main-content" className="wrap pb-24 pt-28 md:pb-36 md:pt-36">
        <h1 className="display">Me</h1>
        <p className="mt-4 max-w-[38rem] text-lg text-ink-muted">Where I go when I’m not at my desk. Tap a place on the map to see my photos from there.</p>
        <PhotoMap />

        <dl className="mt-16 grid grid-cols-3 gap-4 border-y border-border py-8 md:mt-24">
          {tripNumbers.map(({ label, count }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-ink-muted">{label}</dt>
              <dd className="display"><CountUp to={count} /></dd>
            </div>
          ))}
        </dl>

        <div className="mt-16 grid gap-14 md:mt-24 md:grid-cols-2">
          <section>
            <h2 className="text-3xl">What I’m doing now</h2>
            <ul className="mt-6 list-disc space-y-2 pl-5 text-lg marker:text-primary">
              {now.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
          <section>
            <h2 className="text-3xl">Next on my list</h2>
            <ul className="mt-6 flex flex-wrap gap-3 text-lg font-semibold">
              {nextTrips.map((place) => <li key={place} className="rounded-full bg-sky px-5 py-2">{place}</li>)}
            </ul>
          </section>
        </div>

        <section className="mt-16 md:mt-24">
          <h2 className="text-3xl">Hobbies</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {hobbies.map(({ name, note }) => (
              <li key={name} className="rounded-2xl border border-border px-5 py-4">
                <p className="text-lg font-semibold">{name}</p>
                {note && <p className="text-ink-muted">{note}</p>}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16 md:mt-24">
          <h2 className="text-3xl">My story</h2>
          <ol className="mt-8 max-w-[44rem] border-l-2 border-border">
            {story.map(({ when, title, at }) => (
              <li key={title} className="relative pb-8 pl-6 last:pb-0 before:absolute before:-left-[7px] before:top-2 before:h-3 before:w-3 before:rounded-full before:bg-primary sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4">
                <p className="font-semibold text-link">{when}</p>
                <div>
                  <h3 className="text-xl">{title}</h3>
                  {at && <p className="mt-1 text-ink-muted">{at}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer />
      </Hold>
    </>
  );
}
