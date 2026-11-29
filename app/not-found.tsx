import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden px-6">
      <div className="hero-grid pointer-events-none absolute inset-0 -z-20 opacity-50" />
      <div className="hero-glow pointer-events-none absolute inset-0 -z-10" />

      <div className="relative max-w-md text-center">
        <BrandLogo className="justify-center" />
        <p className="text-primary mt-10 font-mono text-xs tracking-[0.24em] uppercase">
          404 · Not found
        </p>
        <h1 className="font-heading mt-4 text-3xl font-semibold tracking-[-0.04em] text-balance sm:text-4xl">
          This page respawned somewhere else.
        </h1>
        <p className="text-muted-foreground mt-3 text-sm leading-6">
          The route does not exist, or the game was removed from the catalog.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">
              <ArrowLeft />
              Back home
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/games">
              <Search />
              Browse games
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
