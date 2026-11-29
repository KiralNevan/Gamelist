"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden px-6">
      <div className="hero-grid pointer-events-none absolute inset-0 -z-20 opacity-50" />
      <div className="hero-glow pointer-events-none absolute inset-0 -z-10" />

      <div className="relative max-w-md text-center">
        <BrandLogo className="justify-center" />
        <p className="text-destructive mt-10 font-mono text-xs tracking-[0.24em] uppercase">
          Save file interrupted
        </p>
        <h1 className="font-heading mt-4 text-3xl font-semibold tracking-[-0.04em] text-balance sm:text-4xl">
          Something went wrong.
        </h1>
        <p className="text-muted-foreground mt-3 text-sm leading-6">
          We could not load this page. Try again, or head back to the catalog.
        </p>
        {error.digest ? (
          <p className="text-muted-foreground mt-4 font-mono text-[0.68rem]">
            Reference: {error.digest}
          </p>
        ) : null}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={reset}>
            <RotateCcw />
            Try again
          </Button>
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft />
              Back home
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
