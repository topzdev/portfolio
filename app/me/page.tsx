import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Hold } from "@/components/layout/Hold";
import { PhotoMap } from "@/components/photos/PhotoMap";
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
      </main>
      <Footer />
      </Hold>
    </>
  );
}
