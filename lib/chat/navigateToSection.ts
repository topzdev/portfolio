import { scrollToSection } from "@/lib/utils";
import { isSectionId } from "@/lib/data/sections";

export function navigateToWebsiteSection(
  sectionId: string,
  options?: {
    pathname?: string;
    closeChat?: () => void;
  },
): void {
  if (!isSectionId(sectionId)) return;

  options?.closeChat?.();

  const isHome = !options?.pathname || options.pathname === "/";

  if (isHome) {
    window.requestAnimationFrame(() => scrollToSection(sectionId));
    return;
  }

  window.location.assign(`/#${sectionId}`);
}

/** Parse #section-id or /#section-id into a section id, if valid. */
export function parseSectionHref(href: string): string | null {
  const trimmed = href.trim();
  const match = /^(?:\/#|#)([a-z-]+)$/.exec(trimmed);
  if (!match) return null;
  const id = match[1];
  return isSectionId(id) ? id : null;
}

export function isExternalHref(href: string): boolean {
  return /^(https?:|mailto:|tel:)/i.test(href.trim());
}
