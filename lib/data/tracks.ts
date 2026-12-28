import generated from "@/lib/data/tracks.generated.json";

export type Track = {
  title: string;
  artist: string;
  src: string;
  cover: string | null;
};

export const tracks: Track[] = generated;

/**
 * My favourites on YouTube Music: the part after "list=" in the playlist's share link.
 * The playlist must be public or unlisted. "Liked music" (LM) is always private, so it can't play here.
 */
export const FAVOURITES_PLAYLIST: string = "PLWJvGii7FViA";
