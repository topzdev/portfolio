"use client";

import { useRef, type FormEvent } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Memoji } from "@/components/hero/Memoji";
import { Icon } from "@/components/icons/Icons";
import { useChat } from "@/components/providers/ChatProvider";
import { useMusic } from "@/components/providers/MusicProvider";
import { CHAT_SUGGESTED_QUESTIONS } from "@/lib/data/chatbot";
import { profile } from "@/lib/data/profile";

gsap.registerPlugin(useGSAP);

export function Hero() {
  const { ask } = useChat();
  const { tracks, playing, toggle } = useMusic();
  const scope = useRef<HTMLElement>(null);

  // The page's one entrance: the memoji pops up from behind the question bar.
  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-memoji]", { yPercent: 55, duration: 0.9, ease: "back.out(1.3)" });
      });
    },
    { scope },
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("question") as HTMLInputElement;
    const question = input.value.trim();
    if (!question) {
      input.focus();
      return;
    }
    ask(question);
    input.value = "";
  };

  return (
    <section ref={scope} id="top" className="bg-sky">
      <div className="wrap grid items-end gap-10 pb-16 pt-28 md:pb-20 lg:min-h-[min(100svh,52rem)] lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div className="self-center">
          <h1 className="text-[clamp(3rem,1.6rem+6.4vw,6.75rem)] font-extrabold leading-[0.95] tracking-[-0.045em]">
            Christian Lugod
          </h1>
          <p className="mt-6 max-w-[34rem] text-xl leading-normal sm:text-[1.375rem]">
            {profile.intro}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#work" className="btn btn-primary">See my work</a>
            <a href={profile.resumeUrl} target="_blank" rel="noopener" className="btn btn-quiet">
              Open résumé
            </a>
            {tracks.length > 0 ? (
              <button type="button" onClick={() => toggle()} className="btn btn-quiet">
                <Icon name={playing ? "pause" : "play"} />
                {playing ? "Pause music" : "Play my music"}
              </button>
            ) : null}
          </div>
        </div>

        <div className="mx-auto w-full max-w-[27rem]">
          <div className="overflow-hidden px-10 sm:px-12">
            <div data-memoji>
              <Memoji listening={playing} className="block w-full" />
            </div>
          </div>
          <form onSubmit={handleSubmit} className="relative">
            <label htmlFor="hero-question" className="sr-only">
              Ask the AI assistant about Christian
            </label>
            <input
              id="hero-question"
              name="question"
              autoComplete="off"
              maxLength={500}
              placeholder="Ask my AI about me…"
              className="h-16 w-full rounded-2xl border border-ink-muted/60 bg-field pl-5 pr-16 text-lg placeholder:text-ink-muted"
            />
            <button
              type="submit"
              aria-label="Ask"
              className="absolute right-2 top-2 flex h-12 w-12 items-center justify-center rounded-xl bg-action text-white hover:bg-action-hover"
            >
              <Icon name="send" />
            </button>
          </form>
          <ul className="mt-4 space-y-1">
            {CHAT_SUGGESTED_QUESTIONS.slice(0, 3).map((question) => (
              <li key={question}>
                <button
                  type="button"
                  onClick={() => ask(question)}
                  className="rounded px-1 py-1 text-left text-link underline decoration-link/35 underline-offset-4 hover:decoration-link"
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
