import { GithubContributions } from "@/components/layout/GithubContributions";
import { ShareButton } from "@/components/layout/ShareButton";
import { Lifter } from "@/components/layout/Lifter";
import { FooterIcon } from "@/components/icons/FooterIcons";
import { profile } from "@/lib/data/profile";
import { contactLinks, socialLinks } from "@/lib/data/socials";
import styles from "./Footer.module.css";

const linkProps = (url: string) =>
  url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};

export function Footer() {
  return (
    <footer className={`${styles.footer} bg-night text-white`}>
      <div className="wrap">
        <div className={`${styles.text} flex flex-col justify-between gap-7 lg:gap-5 lg:pt-6 xl:gap-10 xl:pt-16`}>
        <GithubContributions username="topzdev" className={`${styles.count} flex flex-col justify-center`} />

        <div className="grid gap-5 xl:gap-8 min-[90rem]:grid-cols-[minmax(0,1fr)_auto] min-[90rem]:items-center">
          <ul className="grid justify-items-start gap-1">
            {contactLinks.map((link, index) => (
              <li key={link.label}>
                <a
                  href={link.url}
                  className={`flex min-h-12 items-center gap-3 hover:text-spark ${
                    index === 0
                      ? "text-[clamp(1.15rem,5.4vw,2.5rem)] lg:text-[2rem] font-bold tracking-tight"
                      : "text-xl font-semibold text-white/85"
                  }`}
                >
                  <FooterIcon name={link.icon} className="h-[1em] w-[1em] shrink-0" />
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <ul className="grid grid-cols-2 gap-3 lg:max-xl:gap-2 sm:grid-cols-4 min-[90rem]:grid-cols-2">
            {socialLinks.map((link) => (
              <li key={link.label}>
                <a
                  href={link.url}
                  {...linkProps(link.url)}
                  className="flex min-h-14 items-center gap-2.5 rounded-2xl bg-night/75 ring-1 ring-white/15 px-4 lg:max-xl:px-3 min-[90rem]:px-5 font-semibold transition-colors hover:bg-night hover:text-spark min-[90rem]:min-w-40"
                >
                  <FooterIcon name={link.icon} className="h-5 w-5 shrink-0" />
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Share is on the left: "Back to top" floats over the right end. */}
        <div className="flex items-center gap-1 border-t border-white/10 pt-3 text-sm text-white/70">
          <ShareButton className="-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:text-spark" />
          <p className="pr-12 max-sm:pr-24">Designed and built by {profile.name}, © {new Date().getFullYear()}</p>
        </div>
        </div>
      </div>
      <Lifter />
    </footer>
  );
}
