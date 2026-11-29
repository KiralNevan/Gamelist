import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="GameList home"
      className={cn(
        "group focus-visible:ring-ring/50 inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3",
        className,
      )}
    >
      <span className="bg-primary text-primary-foreground relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-[0.6rem] shadow-[0_0_28px_-8px_var(--primary)] transition-transform duration-300 group-hover:-rotate-3">
        <span className="font-mono text-[0.68rem] font-bold tracking-[-0.1em]">GL</span>
        <span className="absolute inset-x-0 top-0 h-px bg-white/40" />
      </span>
      {showWordmark ? (
        <span className="text-foreground text-[0.95rem] font-semibold tracking-tight">
          GameList
        </span>
      ) : null}
    </Link>
  );
}
