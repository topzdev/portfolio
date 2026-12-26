import { GithubContributions } from "@/components/layout/GithubContributions";
import { FooterIcon } from "@/components/icons/FooterIcons";
import { profile } from "@/lib/data/profile";
import { contactLinks, socialLinks } from "@/lib/data/socials";

export function Footer() {
  return (
    <footer className="bg-night text-white">
      <div className="wrap pb-28 pt-16">
        <GithubContributions username="topzdev" />
        <ul className="mt-14 flex flex-wrap gap-x-8 gap-y-4">
          {[...contactLinks, ...socialLinks].map((link) => {
            const external = link.url.startsWith("http");
            return (
              <li key={link.label}>
                <a
                  href={link.url}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  className="flex min-h-11 items-center gap-2.5 font-medium hover:text-spark"
                >
                  <FooterIcon name={link.icon} className="h-5 w-5" />
                  {link.label}
                </a>
              </li>
            );
          })}
        </ul>
        <p className="mt-10 text-white/70">
          Designed and built by {profile.name}, © {new Date().getFullYear()}
        </p>
      </div>
    </footer>
  );
}
