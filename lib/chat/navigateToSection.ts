import { scrollToSection } from "@/lib/utils";
import { isSectionId } from "@/lib/data/sections";

export function navigateToWebsiteSection(
  sectionId: string,
  options: {
    closeChat?: () => void;
    /** Next's router. A full page load would stop the music. */
    push: (href: string) => void;
  },
): void {
  if (!isSectionId(sectionId)) return;

  options.closeChat?.();

  if (document.getElementById(sectionId)) {
    window.requestAnimationFrame(() => scrollToSection(sectionId));
    return;
  }

  options.push(`/#${sectionId}`);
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
