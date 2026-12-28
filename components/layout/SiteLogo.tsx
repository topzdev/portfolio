import Link from "next/link";
import { cn } from "@/lib/utils";

export function SiteLogo({ href, compact = false }: { href: string; compact?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "mr-auto flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-[1.375rem]/none font-extrabold tracking-tight",
        compact && "max-[22rem]:gap-1 max-[22rem]:text-xl",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-9 bg-current [mask:url('/topzdev-logo.svg')_center/contain_no-repeat]",
          compact && "max-[22rem]:size-8",
        )}
      />
      topzdev
    </Link>
  );
}
