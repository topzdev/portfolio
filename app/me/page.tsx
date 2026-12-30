import { Caveat, Kaushan_Script } from "next/font/google";
import { Calm } from "@/components/fx/Calm";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Hold } from "@/components/layout/Hold";
import { Doodle, Sticker } from "@/components/photos/Decor";
import { Intro } from "@/components/photos/Intro";
import { LazyImage, LazyPhoto } from "@/components/photos/LazyPhoto";
import music from "@/components/photos/Music.module.css";
import notes from "@/components/photos/Notes.module.css";
import { Scrapbook } from "@/components/photos/Scrapbook";
import styles from "@/components/photos/Scrapbook.module.css";
import { Ticket } from "@/components/photos/Ticket";
import { Travels } from "@/components/photos/Travels";
import travels from "@/components/photos/Travels.module.css";
import { Walkman } from "@/components/photos/Walkman";
import { hobbies } from "@/lib/data/hobbies";
import { lifts } from "@/lib/data/lifts";
import { boardPhotos, nextTrips, now, story } from "@/lib/data/me";
import { photos } from "@/lib/data/photos";
import { profile } from "@/lib/data/profile";
import { PHOTO_HOST, TOP_PHOTOS } from "@/lib/photoUrl";
import { pageMeta } from "@/lib/seo";
import { trips } from "@/lib/trips";

// Cut-outs of my own photos: kept at the photo host, not in this public repo.
const FAMILY = "https://res.cloudinary.com/topzdev/image/upload/f_auto,q_auto/v1798594930/portfolio/me/family-sticker-1";
const RIDERS = "https://res.cloudinary.com/topzdev/image/upload/f_auto,q_auto/v1798594931/portfolio/me/riders-sticker-1";

const hand = Caveat({ subsets: ["latin"], weight: "600", variable: "--font-hand", display: "swap", preload: false });
const brush = Kaushan_Script({ subsets: ["latin"], weight: "400", variable: "--font-brush", display: "swap", preload: false });

export const metadata = pageMeta({
  title: "Me",
  description: `The scrapbook of ${profile.name}: a map of my trips with the photos, the stamp and the sticker of every place around it.`,
  path: "/me",
});

const altOf = (name: string) => photos.find(({ file }) => file === name)!.alt;
const whenOf = (name: string) => trips.flatMap((trip) => trip.photos).find(({ file }) => file === name)!.when;

/** At the top of the page, so not on the board again. */
const intro = TOP_PHOTOS.map((name) => ({ ...boardPhotos.find(({ file }) => file === name)!, when: whenOf(name) }));

const print = ({ file, alt, place }: (typeof boardPhotos)[number]) => (
  <div key={file} className={notes.spot}>
    <figure data-loose className={`${styles.polaroid} ${styles.tape}`}>
      <LazyPhoto file={file} alt={alt} size="card" />
      <figcaption className={styles.caption}>{place}<small>{whenOf(file)}</small></figcaption>
    </figure>
  </div>
);

/** Stickers around the Walkman. The bear stands on it. */
const FANS = [
  { name: "graduation-bear", alt: "Sticker of the bear of Kanye West’s Graduation" },
  { name: "eminem", alt: "Sticker of Eminem reaching out his hand" },
  { name: "drake", alt: "Sticker of Drake looking down" },
];
const fan = ({ name, alt }: (typeof FANS)[number]) => <LazyImage key={name} data-loose src={`/scrapbook/${name}.webp`} alt={alt} width={400} height={480} className={`${music.sticker} ${music[name]}`} />;

/** Kanye West's albums: three covers with the vinyl coming out, and a vinyl alone. */
const RECORDS = [
  { name: "graduation", title: "Graduation" },
  { name: "ye", title: "ye" },
  { name: "mbdtf", title: "My Beautiful Dark Twisted Fantasy" },
  { name: "jesus-is-king", title: "Jesus Is King", alone: true },
];

/** Drawn over a title: the line under it and the ticks beside it. */
const stroke = (
  <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden><path d="M0 38C22 35 52 33 78 34M84 11 85 1M88 13 92 3M91 18 99 10" /></svg>
);

/** Drawn, there is nothing to tick here. */
const Box = ({ done }: { done?: boolean }) => (
  <svg viewBox="0 0 20 20" aria-hidden><path d="M3 4 16.5 3 17 17 3.5 17.5Z" />{done && <path d="M6 10 9.5 14 19 1" />}</svg>
);

export default function MePage() {
  return (
    <>
      <Header />
      <div className={styles.whole}>
      <Hold>
      <main id="main-content" className={`${styles.table} ${hand.variable} ${brush.variable}`}>
        <div className="pt-28">
        <Scrapbook>
          <div className="wrap"><Intro photos={intro} /></div>
          <Travels soon={nextTrips}><div className={travels.ticket}><Ticket /></div></Travels>

          <section className={styles.page} data-page="me">
            <div className="wrap">
              <div className={notes.top}>
                <h2 className={styles.heading}>The rest of me</h2>
                <LazyImage data-loose src={FAMILY} alt="My family" width={962} height={488} className={notes.family} />
              </div>
              <div className={notes.board}>
                <div className={notes.notes}>
                  <div className={notes.spot}>
                    <section data-loose className={`${notes.note} ${notes.currently}`}>
                      <Doodle name="controller" className={notes.controller} />
                      <Doodle name="cube" className={notes.cube} />
                      <Doodle name="mountains" className={notes.mountains} />
                      <h2>Currently{stroke}</h2>
                      <ul className={notes.checks}>
                        {now.map((item) => <li key={item}><Box done={!item.startsWith("Planning")} />{item}</li>)}
                      </ul>
                    </section>
                  </div>
                  <div className={notes.spot}>
                    <section data-loose className={`${notes.note} ${notes.next} ${styles.tape}`}>
                      <Doodle name="planepath" className={notes.inkPlane} />
                      <Doodle name="karst" className={notes.karst} />
                      <h2>Up next{stroke}</h2>
                      <ul className={notes.checks}>
                        {nextTrips.map(({ place }) => <li key={place}><Box />{place}</li>)}
                      </ul>
                    </section>
                    <Sticker name="trip-plane-sticker" style={{ bottom: "-3.6rem", left: "4%", width: "8rem", rotate: "-8deg" }} />
                  </div>
                  {hobbies.map(({ name, note, photo }) => photo && (
                    <div key={name} className={notes.spot}>
                      <figure data-loose className={`${styles.polaroid} ${styles.tape}`}>
                        <LazyPhoto file={photo} alt={altOf(photo)} size="card" />
                        <figcaption className={styles.caption}>{name}<small>{note}</small></figcaption>
                      </figure>
                    </div>
                  ))}
                  <div className={notes.spot}>
                    <section data-loose className={`${notes.note} ${notes.hobbies} ${styles.tape}`}>
                      <h2>Hobbies{stroke}</h2>
                      <ul className="mt-4 space-y-2">
                        {hobbies.map(({ name, note, photo }) => !photo && (
                          <li key={name}>
                            <p className="font-semibold">{name}</p>
                            {note && <p>{note}</p>}
                          </li>
                        ))}
                      </ul>
                    </section>
                    <Sticker name="controller-sticker" style={{ top: "-1.5rem", right: "-0.9rem", width: "6.5rem", rotate: "12deg" }} />
                    <Sticker name="printer" className={notes.roomy} style={{ bottom: "-2.25rem", right: "-4.5rem", width: "7.5rem", rotate: "-6deg" }} />
                    <Sticker name="motorcycle" className={notes.motorcycle} />
                  </div>
                  <div className={`${notes.spot} ${notes.wide}`}>
                    <section data-loose className={`${notes.lifting} ${styles.tape}`}>
                      <h2>Lifting</h2>
                      <ul>
                        {lifts.map(({ name, lbs }) => (
                          <li key={name}>
                            <LazyImage src={`/scrapbook/${name.toLowerCase()}.webp`} alt="" width={240} height={240} />
                            {name} <b className={notes.record}><span>{lbs}</span> lbs</b>
                          </li>
                        ))}
                      </ul>
                    </section>
                    <Sticker name="slogan-lift" className={notes.slogan} style={{ width: "clamp(5.5rem, 9vw, 8rem)", rotate: "6deg" }} />
                    <Sticker name="kettlebell" className={notes.roomy} style={{ bottom: "-2rem", left: "-1rem", width: "5rem", rotate: "-10deg" }} />
                    <Sticker name="shaker" className={notes.roomy} style={{ right: "-1.4rem", bottom: "-1.75rem", width: "5.5rem", rotate: "9deg" }} />
                  </div>
                  <div className={`${notes.spot} ${notes.wide} ${notes.riders}`}>
                    <LazyImage data-loose src={RIDERS} alt="Sticker of four riders in helmets on their motorcycles" width={771} height={501} />
                  </div>
                </div>
                <div className={`${notes.spot} ${notes.story}`}>
                  <section data-loose className={styles.torn}>
                    <h2>My story</h2>
                    <ol className="mt-5 border-l-2 border-dashed border-[#b9b2a5]">
                      {story.map(({ when, title, at }) => (
                        <li key={title} className={`relative pb-6 pl-6 last:pb-0 before:absolute before:-left-[7px] before:top-1.5 before:h-3 before:w-3 before:rounded-full before:bg-[#0570b5] ${title === "Freelance front-end developer" ? notes.work : ""}`}>
                          <p className="text-sm font-semibold text-[#0a5c93]">{when}</p>
                          <h3 className="text-lg">{title}</h3>
                          {at && <p className={styles.muted}>{at}</p>}
                          {title === "Freelance front-end developer" && <Sticker name="laptop" className={notes.laptop} />}
                        </li>
                      ))}
                    </ol>
                  </section>
                  <Sticker name="coffee" className={notes.coffee} />
                  <Sticker name="bible" alt="Sticker of a Holy Bible" style={{ right: "23%", bottom: "-2rem", width: "clamp(6.5rem, 9vw, 8.5rem)", rotate: "-5deg" }} />
                  <Sticker name="crucifix" alt="Sticker of a golden crucifix" style={{ right: "-1%", bottom: "-2.25rem", width: "clamp(7rem, 10vw, 9.25rem)", rotate: "4deg" }} />
                  <Sticker name="slogan-leg" className={notes.beside} style={{ top: "62%", left: "-9.75rem", width: "8.5rem", rotate: "-7deg" }} />
                </div>
                <section className={music.music}>
                  <h2 className={styles.heading}>On repeat</h2>
                  <div className={music.stage}>
                    {FANS.slice(0, 1).map(fan)}
                    <Walkman />
                    {FANS.slice(1).map(fan)}
                    {RECORDS.map(({ name, title, alone }) => (
                      <LazyImage key={name} data-loose src={`/scrapbook/record-${name}.webp`} alt={`${alone ? "Vinyl" : "Album cover and vinyl"} of ${title} by Kanye West`} width={alone ? 420 : 560} height={alone ? 420 : 425} className={`${music.record} ${music[name]}`} />
                    ))}
                  </div>
                </section>
                <div className={notes.prints}>
                  {boardPhotos.filter(({ file }) => !TOP_PHOTOS.includes(file)).map(print)}
                <div className={`${notes.spot} ${notes.booth}`}>
                  <div data-loose><LazyPhoto file="photo-booth" alt="Photo booth print with four pictures of the two of us, and the letters C and K with a heart" size="card" /></div>
                </div>
                  <Sticker name="raptor" className={notes.raptor} />
                  <Sticker name="cabin-bag" className={notes.backpack} />
                </div>
              </div>
            </div>
          </section>
          <section className={`wrap ${notes.goats}`}>
            <div className={notes.title}>
              <h2 className={styles.heading}>My GOATs</h2>
              <Sticker name="goat" className={notes.goat} />
            </div>
            <div className={notes.stand}>
              <LazyImage data-loose src="/scrapbook/lebron.webp" alt="Sticker of LeBron James from behind in his number 23 jersey, arms wide, powder in the air above him" width={1720} height={1140} className={notes.lebron} />
              <Sticker name="kanye-goat" alt="Sticker of Kanye West in a dark sweater" className={notes.kanye} />
              <Sticker name="pacquiao" alt="Sticker of Manny Pacquiao pointing, with a champion’s belt held up and another over his shoulder" className={notes.pacquiao} />
            </div>
          </section>
        </Scrapbook>
        </div>
      </main>
      <Footer />
      <Calm />
      </Hold>
      </div>
      {/* Last, never first: Next scrolls to the page's first element, and this one moves to the head, so it wouldn't scroll at all.
          Not preconnect() of react-dom: that also runs on every page that prefetches this one. */}
      <link rel="preconnect" href={PHOTO_HOST} />
    </>
  );
}
