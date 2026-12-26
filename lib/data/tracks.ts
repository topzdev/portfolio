import generated from "@/lib/data/tracks.generated.json";

export type Track = {
  title: string;
  artist: string;
  src: string;
  cover: string | null;
};

export const tracks: Track[] = generated;
