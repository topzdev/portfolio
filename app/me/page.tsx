import { CountUp } from "@/components/fx/CountUp";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Hold } from "@/components/layout/Hold";
import { Board } from "@/components/photos/Board";
import styles from "@/components/photos/Board.module.css";
import { LazyPhoto } from "@/components/photos/LazyPhoto";
import { PhotoMap } from "@/components/photos/PhotoMap";
import { hobbies } from "@/lib/data/hobbies";
import { boardPhotos, nextTrips, now, story, tripNumbers } from "@/lib/data/me";
import { photos } from "@/lib/data/photos";
import { profile } from "@/lib/data/profile";
import { PHOTO_HOST } from "@/lib/photoUrl";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Me",
  description: `Travel photos by ${profile.name} on a map: tap the Philippines, then a place, to see what it looked like.`,
  path: "/me",
});

const altOf = (name: string) => photos.find(({ file }) => file === name)!.alt;

export default function MePage() {
  return (
    <>
      {/* Not preconnect() of react-dom: that also runs on every page that prefetches this one. */}
      <link rel="preconnect" href={PHOTO_HOST} />
      <Header />
      <Hold>
      <main id="main-content" className="wrap pb-24 pt-28 md:pb-36 md:pt-36">
        <h1 className="display">Me</h1>
        <p className="mt-4 max-w-[38rem] text-lg text-ink-muted">Where I go when I’m not at my desk. Tap the Philippines on the map, then a place, to see my photos from there.</p>
        <PhotoMap soon={nextTrips}>
          <section className="mt-8">
            <h2 className="text-2xl">Next on my list</h2>
            <ul className="mt-3 flex flex-wrap gap-2 font-semibold">
              {nextTrips.map(({ place }) => <li key={place} className="rounded-full bg-spark px-4 py-2 text-[#1d1d1f]">{place}</li>)}
            </ul>
          </section>
        </PhotoMap>

        <dl className="mt-16 grid grid-cols-3 gap-4 border-y border-border py-8 md:mt-24">
          {tripNumbers.map(({ label, count }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-ink-muted">{label}</dt>
              <dd className="display"><CountUp to={count} /></dd>
            </div>
          ))}
        </dl>

        <Board>
          <section className={styles.card}>
            <h2 className="text-2xl">What I’m doing now</h2>
            <ul className="mt-4 list-disc space-y-1.5 pl-5 marker:text-primary">
              {now.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
          {hobbies.map(({ name, note, photo }) => photo && (
            <section key={name} className={`${styles.photo} ${styles.wide}`}>
              <LazyPhoto file={photo} alt={altOf(photo)} size="card" />
              <h2 className="text-2xl">{name}</h2>
              <p>{note}</p>
            </section>
          ))}
          <section className={styles.card}>
            <h2 className="text-2xl">Hobbies</h2>
            <ul className="mt-4 space-y-3">
              {hobbies.map(({ name, note, photo }) => !photo && (
                <li key={name}>
                  <p className="font-semibold">{name}</p>
                  {note && <p className="text-ink-muted">{note}</p>}
                </li>
              ))}
            </ul>
          </section>
          <section className={`${styles.card} ${styles.tall}`}>
            <h2 className="text-2xl">My story</h2>
            <ol className="mt-6 border-l-2 border-border">
              {story.map(({ when, title, at }) => (
                <li key={title} className="relative pb-6 pl-6 last:pb-0 before:absolute before:-left-[7px] before:top-1.5 before:h-3 before:w-3 before:rounded-full before:bg-primary">
                  <p className="text-sm font-semibold text-link">{when}</p>
                  <h3 className="text-lg">{title}</h3>
                  {at && <p className="text-ink-muted">{at}</p>}
                </li>
              ))}
            </ol>
          </section>
          {boardPhotos.map(({ file, alt, place }) => (
            <figure key={file} className={styles.photo}>
              <LazyPhoto file={file} alt={alt} size="card" />
              <figcaption>{place}</figcaption>
            </figure>
          ))}
        </Board>
      </main>
      <Footer />
      </Hold>
    </>
  );
}
