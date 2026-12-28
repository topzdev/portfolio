"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FacebookIcon, LinkedInIcon } from "@/components/icons/FooterIcons";
import { Icon } from "@/components/icons/Icons";
import { SHARE_PAGES, SHARED, videoToShare, wayToShare, type Way } from "@/lib/share";

const ROW = "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-semibold hover:bg-sky disabled:cursor-wait disabled:text-ink-muted";

let video: Promise<File> | null = null;
/** Fetched once, for the header and the footer. After a failure the next try starts again. */
const getVideo = () => (video ??= fetch("/share-video.mp4").then(async (response) => {
  if (!response.ok) throw new Error(`The video: ${response.status}`);
  return videoToShare([await response.blob()]);
}).catch((error) => {
  video = null;
  throw error;
}));

/** Opens the phone's share menu. False when that failed: closing it without sharing is no failure. */
const share = (data: ShareData) => navigator.share(data).then(() => true, (error) => error?.name === "AbortError");

/** The site in the visitor's own share menu, with the video where that is possible. Computers get a small menu. */
export function ShareButton({ className, children }: { className?: string; children?: ReactNode }) {
  const [way, setWay] = useState<Way | null>(null);

  const start = async () => {
    const best = wayToShare(navigator, matchMedia("(pointer: coarse)").matches);
    if (best !== "link") setWay(best);
    else if (!(await share({ url: SHARED }))) setWay("menu");
  };

  return (
    <>
      <button type="button" onClick={start} aria-label="Share this site" className={className}>
        <Icon name="share" />
        {children}
      </button>
      {/* Not inside the menu of the header: that disappears when a phone is turned, and an open dialog in it would leave the page stuck. */}
      {way && createPortal(<SharePanel way={way} onClose={() => setWay(null)} />, document.body)}
    </>
  );
}

function SharePanel({ way, onClose }: { way: Way; onClose: () => void }) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  // A phone only opens its share menu right after a tap, so the video has to be here before "Share the video" is tapped.
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [noVideo, setNoVideo] = useState(false);

  useEffect(() => { if (!dialog.current!.open) dialog.current!.showModal(); }, []);

  useEffect(() => {
    if (way !== "video") return;
    let gone = false;
    getVideo().then((got) => { if (!gone) setFile(got); }, () => {
      if (gone) return;
      setNoVideo(true);
      setStatus("The video didn’t load. You can still share the link.");
    });
    return () => { gone = true; };
  }, [way]);

  const send = async (data: ShareData) => {
    setStatus("");
    if (await share(data)) dialog.current?.close(); // which also gives the focus back to the button
    else setStatus("That didn’t work. Copy the link instead.");
  };
  const copy = () => navigator.clipboard.writeText(SHARED).then(() => setStatus("Link copied."), () => setStatus(`Copy this link: ${SHARED}`));

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      onKeyDown={(event) => event.stopPropagation()} // the desk has keys of its own
      className="m-auto w-[min(92vw,20rem)] overscroll-contain rounded-2xl bg-surface p-0 text-ink"
    >
      <div className="p-3">
        <div className="flex items-center justify-between pl-3">
          <h2 id={titleId} className="text-lg">Share this site</h2>
          <form method="dialog">
            <button aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-sky"><Icon name="close" /></button>
          </form>
        </div>
        <ul className="mt-1">
          {way === "video" && <>
            {!noVideo && <li>
              <button type="button" disabled={!file} onClick={() => send({ files: [file!], url: SHARED })} className={ROW}>
                <Icon name="play" />{file ? "Share the video" : "Getting the video…"}
              </button>
            </li>}
            <li><button type="button" onClick={() => send({ url: SHARED })} className={ROW}><Icon name="share" />Share the link</button></li>
          </>}
          <li><button type="button" onClick={copy} className={ROW}><Icon name="link" />Copy link</button></li>
          {way === "menu" && <>
            <li><a href={SHARE_PAGES.Facebook} target="_blank" rel="noopener noreferrer" className={ROW}><FacebookIcon className="h-5 w-5" />Facebook</a></li>
            <li><a href={SHARE_PAGES.LinkedIn} target="_blank" rel="noopener noreferrer" className={ROW}><LinkedInIcon className="h-5 w-5" />LinkedIn</a></li>
          </>}
        </ul>
        <p role="status" className="min-h-6 px-3 text-sm text-ink-muted">{status}</p>
      </div>
    </dialog>
  );
}
