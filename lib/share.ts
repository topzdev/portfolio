import { profile } from "@/lib/data/profile";

/** What every way to share sends people to. */
export const SHARED = profile.seo.url;

const shared = encodeURIComponent(SHARED);
/** Plain pages of theirs, so nothing of theirs loads on this site. */
export const SHARE_PAGES = {
  Facebook: `https://www.facebook.com/sharer/sharer.php?u=${shared}`,
  LinkedIn: `https://www.linkedin.com/sharing/share-offsite/?url=${shared}`,
};

export const videoToShare = (bytes: BlobPart[]) => new File(bytes, "christian-lugod.mp4", { type: "video/mp4" });

/** "video" and "link" open the phone's own share menu. "menu" is ours, for computers and for phones without one. */
export type Way = "video" | "link" | "menu";
export function wayToShare(browser: Partial<Pick<Navigator, "share" | "canShare">>, touch: boolean): Way {
  if (!touch || !browser.share) return "menu";
  // An empty file is enough to ask with: the real one is only fetched when it can be used.
  return browser.canShare?.({ files: [videoToShare([])], url: SHARED }) ? "video" : "link";
}
