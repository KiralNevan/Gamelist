import Link from "next/link";
import { ArrowLeft, LibraryBig, LockKeyhole, UserRound } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";

const points = [
  {
    icon: LibraryBig,
    text: "One entry per game, across every platform.",
  },
  {
    icon: LockKeyhole,
    text: "Private notes that never appear on your profile.",
  },
  {
    icon: UserRound,
    text: "A public profile worth sharing, when you are ready.",
  },
] as const;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="border-border/70 bg-card/20 relative hidden min-h-svh flex-col justify-between overflow-hidden border-r p-10 lg:flex xl:p-14">
        <div className="hero-grid pointer-events-none absolute inset-0 -z-20 opacity-50" />
        <div className="hero-glow pointer-events-none absolute inset-0 -z-10" />

        <div className="relative">
          <BrandLogo />
          <h2 className="font-heading mt-16 max-w-md text-4xl leading-[1.02] font-semibold tracking-[-0.045em] text-balance xl:text-5xl">
            Your backlog, finally in one place.
          </h2>
          <p className="text-muted-foreground mt-5 max-w-sm text-sm leading-6">
            Track what you play, rate what you finish, and keep the reviews you want to share.
          </p>

          <ul className="mt-10 space-y-4">
            {points.map((point) => {
              const Icon = point.icon;

              return (
                <li
                  key={point.text}
                  className="text-muted-foreground flex items-start gap-3 text-sm leading-6"
                >
                  <span className="border-border/70 bg-background/60 text-primary mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border">
                    <Icon className="size-3.5" />
                  </span>
                  {point.text}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="text-muted-foreground relative flex items-center justify-between text-xs">
          <span>GameList · Track. Rate. Review. Discover.</span>
          <Link
            href="/"
            className="hover:text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            Home
          </Link>
        </div>
      </aside>

      <main className="flex min-h-svh flex-col">
        <div className="border-border/60 flex items-center justify-between border-b px-4 py-4 lg:hidden">
          <BrandLogo />
          <Link
            href="/"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
          >
            <ArrowLeft className="size-4" />
            Home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
