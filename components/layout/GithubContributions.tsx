"use client";

import { useEffect, useRef, useState } from "react";
import { afterLoad } from "@/components/fx/afterLoad";
import { Icon } from "@/components/icons/Icons";
import { tileGrid } from "./tileGrid";

type ContributionDay = {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
};

type ApiResponse = {
  total: Record<string, number> | number;
  contributions: ContributionDay[];
};

type CalendarState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; days: ContributionDay[]; total: number };

const LEVEL_CLASS: Record<ContributionDay["level"], string> = {
  0: "fill-white/20",
  1: "fill-[#0993e5]/45",
  2: "fill-[#0993e5]/65",
  3: "fill-[#0993e5]/85",
  4: "fill-[#3db4ff]",
};

const PLACEHOLDER = Array<ContributionDay>(371).fill({ date: "", count: 0, level: 0 });

/** The number, and the days themselves as the background of whatever this is in. */
export function GithubContributions({ username, className }: { username: string; className?: string }) {
  const [state, setState] = useState<CalendarState>({ status: "loading" });
  const tiles = useRef<SVGSVGElement>(null);
  const [ratio, setRatio] = useState(2.5);

  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => setRatio(contentRect.width / contentRect.height || 2.5));
    observer.observe(tiles.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          `https://github-contributions-api.jogruber.de/v4/${username}?y=last`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const data = (await response.json()) as ApiResponse;
        const days = data.contributions ?? [];
        const total = days.reduce((sum, day) => sum + day.count, 0);

        setState({ status: "ready", days, total });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("GitHub contributions fetch failed:", error);
        setState({ status: "error" });
      }
    }

    const cancel = afterLoad(() => void load());

    return () => {
      cancel();
      controller.abort();
    };
  }, [username]);

  const days = state.status === "ready" ? state.days : PLACEHOLDER;
  const { rows, columns } = tileGrid(ratio, days.length);
  const oldest = rows * columns - days.length; // the newest day is in the last tile
  const isLoading = state.status === "loading";

  return (
    <section aria-label="GitHub contributions in the last year" className={className}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h2 className="text-xl">On GitHub</h2>
          {state.status !== "error" ? (
            <p className={`mt-3 flex flex-wrap items-baseline gap-x-3 ${isLoading ? "invisible" : ""}`}>
              <span className="display tabular-nums">
                {state.status === "ready" ? state.total.toLocaleString("en-US") : 0}
              </span>
              <span className="text-lg text-white/70">contributions in the last year</span>
            </p>
          ) : null}
        </div>
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-white/20 px-5 font-semibold hover:border-spark hover:text-spark"
        >
          @{username}
          <Icon name="external" className="h-4 w-4" />
        </a>
      </div>

      <svg ref={tiles} aria-hidden viewBox={`0 0 ${columns} ${rows}`} preserveAspectRatio="xMaxYMid slice" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-20">
        {Array.from({ length: columns * rows }, (_, index) => (
          <rect key={index} x={Math.floor(index / rows) + 0.06} y={(index % rows) + 0.06} width={0.88} height={0.88} rx={0.2} className={LEVEL_CLASS[days[index - oldest]?.level ?? 0]} />
        ))}
      </svg>
    </section>
  );
}
