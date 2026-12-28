"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { KOFI } from "@/lib/data/kofi";
import { Icon } from "@/components/icons/Icons";
import { ShareButton } from "@/components/layout/ShareButton";
import { SiteLogo } from "@/components/layout/SiteLogo";
import { useTheme } from "@/components/providers/ThemeProvider";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#projects", label: "Projects" },
  { href: "/#skills", label: "Skills" },
  { href: "/#about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/#contact", label: "Contact" },
];

// Ko-fi's own button, saved here so visitors load nothing from Ko-fi.
// eslint-disable-next-line @next/next/no-img-element -- a 4 KB fixed-size picture
const badge = <img src="/kofi-badge.png" alt="Buy me a coffee on Ko-fi" width={143} height={36} />;

export function Header({ links = LINKS, home = "/", action }: { links?: typeof LINKS; home?: string; action?: React.ReactNode }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // An extra action leaves no room for the full links until a wider screen.
  const hasAction = Boolean(action);
  const hideOnWide = hasAction ? "lg:hidden" : "md:hidden";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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
      className={cn(
        "fixed inset-x-0 top-0 z-30 border-b pt-[env(safe-area-inset-top)] transition-colors print:hidden",
        scrolled || open ? "border-border bg-surface" : "border-transparent",
      )}
    >
      <div className={cn(
        "wrap flex h-16 items-center gap-2 md:max-[54rem]:gap-1",
        hasAction && "max-[26rem]:gap-0 max-[26rem]:px-2 max-[22rem]:px-1",
      )}>
        <SiteLogo href={home} compact={hasAction} />
        <nav aria-label="Main" className={cn("hidden", hasAction ? "lg:block" : "md:block")}>
          <ul className="flex">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="block rounded-lg px-3 py-2 font-medium hover:text-link md:max-[54rem]:px-1.5">{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* No links means /hire: an employer page doesn't ask for money. */}
        {links.length > 0 && <a
          href={KOFI}
          target="_blank"
          rel="noopener"
          className={cn("hidden min-h-11 shrink-0 items-center rounded-xl", hasAction ? "lg:flex" : "md:flex")}
        >
          {badge}
        </a>}
        {action}
        {/* In the menu where there is one. */}
        <ShareButton className={cn("h-11 w-11 shrink-0 items-center justify-center rounded-full hover:text-link", !links.length ? "flex" : hasAction ? "hidden lg:flex" : "hidden md:flex")} />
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
            hasAction && "max-[22rem]:-mr-1",
            hideOnWide,
          )}
        >
          <Icon name={open ? "close" : "menu"} className="h-6 w-6" />
        </button>}
      </div>
      <nav id="mobile-menu" aria-label="Main" hidden={!open} className={cn("max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-border", hideOnWide)}>
        <ul className="wrap py-3">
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
