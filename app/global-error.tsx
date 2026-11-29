"use client";

import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-background text-foreground grid min-h-svh place-items-center px-6">
        <div className="max-w-md text-center">
          <p className="text-destructive font-mono text-xs tracking-[0.22em] uppercase">
            Application error
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em]">
            GameList could not start.
          </h1>
          <p className="text-muted-foreground mt-3 text-sm leading-6">
            Reload the page or try again. If it keeps happening, check the server logs.
          </p>
          {error.digest ? (
            <p className="text-muted-foreground mt-4 font-mono text-xs">
              Reference: {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            className="bg-primary text-primary-foreground mt-7 inline-flex h-9 items-center justify-center rounded-lg px-4 text-sm font-medium"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
