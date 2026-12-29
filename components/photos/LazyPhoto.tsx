"use client";

import { useEffect, useRef, useState } from "react";
import { photoUrl, type PhotoSize } from "@/lib/photoUrl";

/** One clear pixel: keeps the place square until then. */
const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** Fetched only when it is almost on the screen. The browser's own loading="lazy" already starts a few screens ahead, which is dozens of photos. */
export function LazyPhoto({ file, alt, size = "square" }: { file: string; alt: string; size?: PhotoSize }) {
  const image = useRef<HTMLImageElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver((seen) => {
      if (!seen.some(({ isIntersecting }) => isIntersecting)) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: "150px" });
    observer.observe(image.current!);
    return () => observer.disconnect();
  }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} src={near ? photoUrl(file, size) : EMPTY} alt={alt} width={240} height={240} draggable={false} />;
}
