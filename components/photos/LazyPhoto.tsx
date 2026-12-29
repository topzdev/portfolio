"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { photoUrl, type PhotoSize } from "@/lib/photoUrl";

/** One clear pixel: keeps the place square until then. */
export const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** Fetched only when it is almost on the screen. The browser's own loading="lazy" already starts a few screens ahead, which is dozens of pictures. */
export function LazyImage({ src, alt, ...rest }: ComponentProps<"img"> & { src: string; alt: string }) {
  const image = useRef<HTMLImageElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    // `scrollMargin` is for photos in a box that scrolls itself, like an open place.
    const observer = new IntersectionObserver((seen) => {
      if (!seen.some(({ isIntersecting }) => isIntersecting)) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: "150px", scrollMargin: "150px" } as IntersectionObserverInit);
    observer.observe(image.current!);
    return () => observer.disconnect();
  }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} src={near ? src : EMPTY} alt={alt} draggable={false} {...rest} />;
}

export const LazyPhoto = ({ file, alt, size = "square" }: { file: string; alt: string; size?: PhotoSize }) => <LazyImage src={photoUrl(file, size)} alt={alt} width={240} height={240} />;
