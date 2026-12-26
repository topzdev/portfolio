"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icons";
import { useTheme } from "@/components/providers/ThemeProvider";
import { cn } from "@/lib/utils";

const LINKS = [
  { id: "work", label: "Work" },
  { id: "projects", label: "Side projects" },
  { id: "skills", label: "Skills" },
  { id: "hobbies", label: "Off work" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

export function Header() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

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
        "fixed inset-x-0 top-0 z-30 border-b transition-colors",
        scrolled || open ? "border-border bg-surface" : "border-transparent",
      )}
    >
      <div className="wrap flex h-16 items-center gap-2">
        <Link href="/" className="mr-auto text-lg font-extrabold tracking-tight">topz.dev</Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex">
            {LINKS.map((link) => (
              <li key={link.id}>
                <Link href={`/#${link.id}`} className="block rounded-lg px-3 py-2 font-medium hover:text-link">{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={resolvedTheme === "dark" ? "Use light theme" : "Use dark theme"}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:text-link"
        >
          <Icon name={resolvedTheme === "dark" ? "sun" : "moon"} />
        </button>
        <button
          ref={menuButton}
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full md:hidden"
        >
          <Icon name={open ? "close" : "menu"} className="h-6 w-6" />
        </button>
      </div>
      <nav id="mobile-menu" aria-label="Main" hidden={!open} className="border-t border-border md:hidden">
        <ul className="wrap py-3">
          {LINKS.map((link) => (
            <li key={link.id}>
              <Link href={`/#${link.id}`} onClick={() => setOpen(false)} className="block py-3 text-xl font-semibold">{link.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
