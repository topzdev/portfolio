/** Heading letters that rise in one by one (idea from React Bits' Split Text, in plain CSS). Read once, as the name. */
export function SplitName({ text, className }: { text: string; className?: string }) {
  let i = 0;
  return (
    <h1 aria-label={text} className={className}>
      {/* Saved PDFs lose the space between split letters, so print the plain name. */}
      <span aria-hidden className="hidden print:inline">{text}</span>
      {text.split(" ").map((word, w) => (
        <span key={w} aria-hidden className="print:hidden">
          {w > 0 && " "}
          <span className="inline-block whitespace-nowrap">
            {[...word].map((letter) => (
              <span key={i} className="split-letter" style={{ animationDelay: `${i++ * 35}ms` }}>{letter}</span>
            ))}
          </span>
        </span>
      ))}
    </h1>
  );
}
