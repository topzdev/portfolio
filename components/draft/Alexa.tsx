"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type FormEvent } from "react";
import styles from "@/components/draft/draft.module.css";
import { Icon } from "@/components/icons/Icons";

/** The parts we use of the browser's speech recognition. TypeScript does not know it, and Firefox does not have it. */
type Ears = {
  lang: string;
  onresult: ((event: { results: { transcript: string }[][] }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};
type EarsMaker = new () => Ears;
const findEars = () => {
  const { SpeechRecognition, webkitSpeechRecognition } = window as { SpeechRecognition?: EarsMaker; webkitSpeechRecognition?: EarsMaker };
  return SpeechRecognition ?? webkitSpeechRecognition;
};

const TROUBLE: Record<string, string> = {
  "not-allowed": "I can’t use your microphone. Allow it in your browser, or type it below.",
  "audio-capture": "I can’t find a microphone. You can type it below.",
  "no-speech": "I didn’t hear anything. Try again?",
};

type Props = {
  examples: string[];
  /** What an example does while someone is about to press it. */
  warns: (words: string) => ButtonHTMLAttributes<HTMLButtonElement>;
  /** Does what was asked, and returns the answer. */
  onOrder: (said: string) => string;
  onHear: (hearing: boolean) => void;
};

/** Talk or type to the Echo Dot. */
export function Alexa({ examples, warns, onOrder, onHear }: Props) {
  const [canHear, setCanHear] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [talk, setTalk] = useState<{ said: string; answer: string } | null>(null);
  const ears = useRef<Ears | null>(null);
  const latest = useRef({ onOrder, onHear });

  useEffect(() => {
    latest.current = { onOrder, onHear };
  });
  useEffect(() => {
    setCanHear(Boolean(findEars()));
    return () => ears.current?.abort();
  }, []);

  const order = (said: string) => setTalk({ said, answer: latest.current.onOrder(said) });
  const hear = () => {
    if (ears.current) return ears.current.abort();
    const Maker = findEars();
    if (!Maker) return;
    const mine = new Maker();
    mine.lang = "en-US";
    mine.onresult = ({ results }) => order(results[0][0].transcript);
    mine.onerror = ({ error }) => {
      if (error !== "aborted") setTalk({ said: "", answer: TROUBLE[error] ?? "I can’t hear you right now. You can type it below." });
    };
    mine.onend = () => {
      ears.current = null;
      setHearing(false);
      latest.current.onHear(false);
    };
    ears.current = mine;
    setTalk(null);
    setHearing(true);
    latest.current.onHear(true);
    mine.start();
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("order") as HTMLInputElement;
    if (!input.value.trim()) return input.focus();
    order(input.value.trim());
    input.value = "";
  };

  return (
    <>
      {canHear && (
        <button type="button" onClick={hear} aria-pressed={hearing} className={styles.talk}>
          <Icon name="mic" />{hearing ? "Listening…" : "Talk to Alexa"}
        </button>
      )}
      {talk && <p>{talk.said && <>“{talk.said}” </>}<strong>{talk.answer}</strong></p>}
      <form onSubmit={submit} className={styles.order}>
        <input name="order" aria-label="Type what Alexa should do" autoComplete="off" maxLength={100} placeholder="Or type it here…" />
        <button type="submit" aria-label="Tell Alexa"><Icon name="send" /></button>
      </form>
      <div className={styles.choices} role="group" aria-label="Things to ask Alexa">
        {examples.map((words) => <button key={words} type="button" {...warns(words)} onClick={() => order(words)}>{words}</button>)}
      </div>
      {canHear && <small className={styles.fine}>Your browser turns your voice into text, and may send it to its maker for that. This site doesn’t keep it.</small>}
    </>
  );
}
