"use client";

import { Pinyon_Script, Tinos } from "next/font/google";
import { useId, useRef } from "react";
import { Icon } from "@/components/icons/Icons";
import { Glass, plaqueWords } from "@/components/sections/Plaque";
import type { Award } from "@/lib/data/career";

const script = Pinyon_Script({ subsets: ["latin"], weight: "400", preload: false });
// Same letter widths as Times New Roman, so the lines fit on every device.
const serif = Tinos({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], preload: false });

const SCHOOL = "Metropolitan Medical Center";
const COLLEGE = "College of Arts Science and Technology";
const NAME = "Christian T. Lugod";
const MAROON = "#9b4761";
const GOLD = "#c8b068";
const STAR = "M0-16 4.7-6.5 15.2-5 7.6 2.5 9.4 13 0 8-9.4 13-7.6 2.5-15.2-5-4.7-6.5Z";

/** The curves along the top; turned half way round, they are the ones along the bottom. */
const corner = (
  <>
    <path fill={MAROON} d="M0 0H850V345C760 185 590 80 370 72C225 70 95 105 0 165Z" />
    <path fill={GOLD} d="M0 82C110 42 260 34 410 54C620 85 770 190 850 345V292C750 160 600 66 410 36C250 16 110 30 0 58Z" />
  </>
);

/** A recreation on US Letter paper: no signatures, signatory names or school seal. */
function Paper({ certificate, className }: { certificate: NonNullable<Award["certificate"]>; className?: string }) {
  const { body, paper, honor, italic, schoolYear, medal } = certificate;
  const slant = italic ? "italic" : "normal";

  return (
    <svg viewBox="0 0 850 1100" aria-hidden="true" className={className} style={serif.style} textAnchor="middle" fill="#2b2b2e">
      <rect width="850" height="1100" fill="#fdfcf9" />
      {corner}
      <g transform="rotate(180 425 550)">{corner}</g>

      <g transform="translate(150 224)" fill="none" stroke={MAROON}>
        <circle r="34" strokeWidth="4" />
        <circle r="26" strokeWidth="1.5" />
        <path d={STAR} fill={MAROON} stroke="none" />
      </g>
      <text x="458" y="220" fontSize="27" fontWeight="700" fill={MAROON} textLength="520">{SCHOOL.toUpperCase()}</text>
      <rect x="198" y="230" width="520" height="28" fill={MAROON} />
      <text x="458" y="250" fontSize="18" fontWeight="700" fill="#fff" textLength="504">{COLLEGE.toUpperCase()}</text>

      <text x="405" y="412" fontSize="180" style={script.style} fill="#3a393d">Certificate</text>
      <text x="575" y="475" fontSize="36" fill="#57565b">OF RECOGNITION</text>
      <rect x="240" y="496" width="290" height="42" fill={MAROON} />
      <text x="385" y="525" fontSize="25" fontStyle="italic" fill="#fff">is presented to</text>
      <text x="425" y="615" fontSize="66" fontWeight="700" fontStyle={slant}>{NAME}</text>

      {body.map((line, i) => (
        <text key={line} x="425" y={665 + i * 29} fontSize={paper ? 25 : 20}>{line}</text>
      ))}
      {paper?.map((line, i) => (
        <text key={line} x="425" y={665 + (body.length + i) * 29} fontSize="25" fontStyle="italic">{line}</text>
      ))}
      {honor.map((line, i) => (
        <text key={line} x="425" y={(paper ? 800 : 828) + i * 46} fontSize={i ? 32 : 44} fontWeight="700" fontStyle={slant}>{line}</text>
      ))}
      {schoolYear ? <text x="425" y="915" fontSize="17">S.Y. {schoolYear}</text> : null}

      {medal ? (
        <g transform="translate(425 1018)">
          <path fill="#c4161c" d="M-58-85H-30L8-30-12-18Z" />
          <path fill="#e0232a" d="M58-85H30L-8-30 12-18Z" />
          <circle r="42" fill="#d9bb62" stroke="#8d7330" strokeWidth="3" />
          <circle r="31" fill="#f1e2a8" stroke="#8d7330" strokeWidth="1.5" />
          <path d={STAR} fill="#8d7330" />
        </g>
      ) : null}
    </svg>
  );
}

/** The words on a certificate, as text. */
function certificateWords({ body, paper, honor, schoolYear, medal }: NonNullable<Award["certificate"]>) {
  return `${SCHOOL}, ${COLLEGE}. Certificate of Recognition, presented to ${NAME}, ${[...body, ...(paper ?? []), ...honor].join(" ")}.${
    schoolYear ? ` S.Y. ${schoolYear}.` : ""
  }${medal ? " Shown with a medal on a red ribbon." : ""}`;
}

/** An award in the list that opens its picture: a certificate mounted on a backing board, or a glass plaque. */
export function PicturedAward({ award }: { award: Award }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { certificate, plaque } = award;
  const kind = certificate ? "certificate" : "plaque";
  const picture = (className: string) =>
    certificate ? <Paper certificate={certificate} className={className} /> : <Glass name={plaque!} className={className} />;

  return (
    <>
      <button type="button" onClick={() => dialogRef.current?.showModal()} aria-haspopup="dialog" className="group flex w-full items-center gap-4 rounded-md text-left">
        {/* Skipped while far off screen, so the certificate fonts are not fetched with the page. */}
        <span className="-m-1 block shrink-0 p-1 [contain-intrinsic-size:auto_4rem_auto_5.2rem] [content-visibility:auto]">
          {picture("block w-16 rounded-[2px] shadow-md ring-1 ring-ink/15 transition-transform group-hover:-rotate-3")}
        </span>
        <span>
          <span className="block font-semibold group-hover:text-link">{award.title}</span>
          <span className="block text-ink-muted">{award.from}, {award.year}</span>
          <span className="link text-sm">View {kind}</span>
        </span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-auto max-h-[94dvh] w-[min(95vw,40rem,max(18rem,(94dvh-9rem)*0.75))] max-w-none overflow-y-auto overscroll-contain rounded-2xl bg-surface p-0 text-ink"
      >
        <div className="p-3 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <h4 id={titleId} className="font-bold">{award.title}</h4>
            <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-sky">
              <Icon name="close" />
            </button>
          </div>

          {certificate ? (
            // Stiff board: a lit top edge, a thick bottom edge and a shadow under it.
            <div className="mb-3 mt-2 rounded-md bg-[#8a6d4f] bg-linear-to-br from-[#a3845f] to-[#77593d] p-[4.5%] shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_5px_0_#4f3a27,0_14px_22px_rgb(0_0_0/0.35)]">
              {picture("block w-full shadow-[0_1px_2px_rgb(0_0_0/0.5),0_3px_8px_rgb(0_0_0/0.25)]")}
            </div>
          ) : (
            <div className="mt-2">{picture("block w-full rounded-md")}</div>
          )}

          {/* The same words as text: read on screen on phones, where the print is small. */}
          <p className="mt-5 text-sm sm:sr-only">{certificate ? certificateWords(certificate) : plaqueWords(plaque!)}</p>
          {certificate ? <p className="mt-3 text-center text-sm text-ink-muted">Recreated for display. Signatures and school seal are left out.</p> : null}
        </div>
      </dialog>
    </>
  );
}
