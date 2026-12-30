import { SetupView } from "@/components/draft/setup/SetupView";
import { profile } from "@/lib/data/profile";
import { shop } from "@/lib/data/shop";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({
    title: "My desk in 3D",
    description: `${profile.name}’s desk as a 3D model, with a list of what is on it.`,
    path: "/setup",
  }),
  // Still a draft that no page links to.
  robots: { index: false },
};

export default function SetupPage() {
  return (
    <>
      <h1 className="sr-only">My desk in 3D</h1>
      <SetupView />
      {/* Readable text for visitors and search engines without the 3D. */}
      <section className="section">
        <div className="wrap">
          <h2 className="reveal section-title">What’s on my desk</h2>
          <ul data-each className="mt-8 grid list-disc gap-x-12 gap-y-1 pl-5 sm:grid-cols-2">
            {shop.map((item) => <li key={item.name}>{item.name}</li>)}
          </ul>
        </div>
      </section>
    </>
  );
}
