/** Is this one of his? The names come from YouTube, so a channel or a title that says so counts, and so does the artist "Ye". */
export const isKanye = ({ title, artist }: { title: string; artist: string }) => /kanye|¥\$/i.test(`${artist} ${title}`) || artist.trim() === "Ye";
