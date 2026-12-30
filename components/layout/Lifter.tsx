"use client";

import { useEffect, useRef, useState } from "react";
import { afterLoad } from "@/components/fx/afterLoad";
import { AskMe } from "@/components/fx/AskMe";
import { claim } from "@/components/fx/onStage";
import outlines from "@/components/fx/outlines.json";
import { useChat } from "@/components/providers/ChatProvider";
import styles from "./Footer.module.css";
import { pictureUrl } from "@/lib/pictureUrl";

/** Christian in the footer, who pushes the section above it up while the visitor scrolls (Footer.module.css). A click on him opens the chat too. */
export function Lifter() {
  const me = useRef<HTMLDivElement>(null);
  const { openChat } = useChat();
  const [loaded, setLoaded] = useState(false); // "lazy" alone gets his picture at once on a short page

  useEffect(() => afterLoad(() => setLoaded(true)), []);

  useEffect(() => {
    const actor = me.current!;
    const seen = new IntersectionObserver((entries) => claim(actor, "lift", entries.at(-1)!.isIntersecting));
    seen.observe(actor);
    return () => {
      seen.disconnect();
      claim(actor, "lift", false);
    };
  }, []);

  return (
    <div>
      <div aria-hidden className={styles.window}><div className={styles.door} /></div>
      <div className={styles.stage}>
        <div className="wrap">
          <div className="relative">
            <div ref={me} aria-hidden className={styles.me}>
              {/* Decoded with the rest, or Safari can leave him out while it does. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={loaded ? pictureUrl("/desk/peek-lift.webp") : undefined} alt="" loading="lazy" decoding="sync" className={styles.sheet} />
              {/* Only for pointers, and not focused. */}
              <button type="button" tabIndex={-1} onMouseDown={(event) => event.preventDefault()} onClick={openChat} className={styles.touch} style={{ clipPath: outlines.lift }} />
            </div>
            <AskMe className={styles.ask} />
          </div>
        </div>
      </div>
    </div>
  );
}
