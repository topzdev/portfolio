/** The address of a picture in public/ that changes when the picture does, so browsers may keep it. next.config.ts says which have one. */
export const pictureUrl = (path: string) => `${process.env.NEXT_PUBLIC_PICTURES ?? ""}${path}`;
