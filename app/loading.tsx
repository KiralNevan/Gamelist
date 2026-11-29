import { BrandLogo } from "@/components/brand/brand-logo";

export default function Loading() {
  return (
    <div className="bg-background grid min-h-svh place-items-center px-6">
      <div className="flex w-full max-w-xs flex-col items-center gap-5 text-center">
        <BrandLogo />
        <div className="bg-muted h-1 w-32 overflow-hidden rounded-full">
          <div className="bg-primary h-full w-1/2 animate-pulse rounded-full" />
        </div>
        <p className="text-muted-foreground text-xs tracking-[0.18em] uppercase">
          Loading your library
        </p>
      </div>
    </div>
  );
}
