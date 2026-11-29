import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";

const footerLinks = [
  { href: "/games", label: "Browse games" },
  { href: "/library", label: "My library" },
  { href: "/login", label: "Log in" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-border/60 bg-background border-t">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.2fr_0.8fr_1fr] lg:px-8">
        <div className="space-y-4">
          <BrandLogo />
          <p className="text-muted-foreground max-w-xs text-sm leading-6">
            A calm place for your backlog, your ratings, and the reviews you actually want to share.
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-col gap-3 text-sm">
          {footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-foreground w-fit transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="text-muted-foreground space-y-2 text-xs leading-5 lg:text-right">
          <p>
            Game data provided by{" "}
            <a
              href="https://rawg.io"
              target="_blank"
              rel="noreferrer"
              className="text-foreground decoration-border hover:text-primary underline underline-offset-4 transition-colors"
            >
              RAWG
            </a>
            .
          </p>
          <p>© 2026 GameList · Built for the backlog.</p>
        </div>
      </div>
    </footer>
  );
}
