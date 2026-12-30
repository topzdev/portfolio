"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { KOFI } from "@/lib/data/kofi";
import { Icon } from "@/components/icons/Icons";
import { ShareButton } from "@/components/layout/ShareButton";
import { SiteLogo } from "@/components/layout/SiteLogo";
import { useTheme } from "@/components/providers/ThemeProvider";
import { pictureUrl } from "@/lib/pictureUrl";
import { cn } from "@/lib/utils";
import styles from "./Header.module.css";

const LINKS = [
  { href: "/#projects", label: "Projects" },
  { href: "/#skills", label: "Skills" },
  { href: "/#about", label: "About" },
  { href: "/me", label: "Me" },
  { href: "/blog", label: "Blog" },
  { href: "/#contact", label: "Contact" },
];

// Ko-fi's own button, saved here so visitors load nothing from Ko-fi. Lazy, or React preloads it on phones too, where it is in the closed menu.
// eslint-disable-next-line @next/next/no-img-element -- a 4 KB fixed-size picture
const badge = <img src={pictureUrl("/kofi-badge.png")} alt="Buy me a coffee on Ko-fi" width={143} height={36} loading="lazy" />;

export function Header({ links = LINKS, home = "/" }: { links?: typeof LINKS; home?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [below, setBelow] = useState(false); // the top of the page is past the strip behind the clock (draft.module.css)
  const [away, setAway] = useState(false); // on phones: gone on the way down, back on the way up
  const menuButton = useRef<HTMLButtonElement>(null);

  // No links means /hire: no menu, and no asking for money or "Hiring?" on an employer page.
  // Everywhere else the "Hiring?" button leaves no room for the full links until a wider screen.
  const hiring = links.length > 0;
  const hideOnWide = hiring ? "lg:hidden" : "md:hidden";

  useEffect(() => {
    let before = window.scrollY;
    const onScroll = () => {
      // iPhones bounce past both ends, which is not the visitor turning around.
      const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
      setScrolled(y > 24);
      setBelow(y > 96);
      if (y <= 64) setAway(false);
      else if (Math.abs(y - before) > 6) setAway(y > before);
      else return;
      before = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      data-scrolled={below || undefined}
      className={cn(
        "fixed top-[calc(0.875rem+env(safe-area-inset-top))] [@media(max-height:500px)]:top-[calc(0.75rem+env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-right))] left-[max(0.5rem,env(safe-area-inset-left))] z-30 mx-auto max-w-[71rem] rounded-3xl border transition-[color,background-color,border-color,box-shadow,opacity,translate] print:hidden",
        // It floats, also at the top of the page: Safari paints the strip behind the clock solid for good
        // once anything fixed and wide has been within 4px of the top edge, even if it is see-through.
        scrolled || open ? styles.glass : "border-transparent",
        open && styles.open,
        // It fades and stays under those 4px. The keyboard still gets to it.
        away && !open && "max-lg:not-has-focus-visible:pointer-events-none max-lg:not-has-focus-visible:-translate-y-1.5 max-lg:not-has-focus-visible:opacity-0",
      )}
    >
      <div className={cn(
        "wrap flex h-14 items-center gap-2 px-3 sm:px-6 md:max-[54rem]:gap-1",
        hiring && "max-[26rem]:gap-0 max-[22rem]:px-1",
      )}>
        <SiteLogo href={home} compact={hiring} />
        <nav aria-label="Main" className={cn("hidden", hiring ? "lg:block" : "md:block")}>
          <ul className="flex">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="block rounded-lg px-3 py-2 font-medium hover:text-link md:max-[54rem]:px-1.5">{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        {links.length > 0 && <a
          href={KOFI}
          target="_blank"
          rel="noopener"
          className={cn("hidden min-h-11 shrink-0 items-center rounded-xl", hiring ? "lg:flex" : "md:flex")}
        >
          {badge}
        </a>}
        {hiring && <Link href="/hire" className={styles.hire}>Hiring?</Link>}
        {/* In the menu where there is one. */}
        <ShareButton className={cn("h-11 w-11 shrink-0 items-center justify-center rounded-full hover:text-link", !links.length ? "flex" : hiring ? "hidden lg:flex" : "hidden md:flex")} />
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={resolvedTheme === "dark" ? "Use light theme" : "Use dark theme"}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:text-link"
        >
          <Icon name={resolvedTheme === "dark" ? "sun" : "moon"} />
        </button>
        {links.length > 0 && <button
          ref={menuButton}
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className={cn(
            "-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
            hiring && "max-[22rem]:-mr-1",
            hideOnWide,
          )}
        >
          <Icon name={open ? "close" : "menu"} className="h-6 w-6" />
        </button>}
      </div>
      <nav id="mobile-menu" aria-label="Main" hidden={!open} className={cn("rounded-b-3xl max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain", hideOnWide)}>
        <ul className="wrap px-3 py-3 sm:px-6">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} onClick={() => setOpen(false)} className="block py-3 text-xl font-semibold">{link.label}</Link>
            </li>
          ))}
          {/* The menu stays open behind the share panel, so the focus can come back to this button. */}
          <li><ShareButton className="flex w-full items-center gap-3 py-3 text-left text-xl font-semibold">Share</ShareButton></li>
          {links.length > 0 && <li>
            <a href={KOFI} target="_blank" rel="noopener" onClick={() => setOpen(false)} className="block w-fit rounded-xl py-3">
              {badge}
            </a>
          </li>}
        </ul>
      </nav>
    </header>
  );
}
