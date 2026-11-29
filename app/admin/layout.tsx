import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { AuthMenu } from "@/components/auth/auth-menu";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth-guard";

export const metadata: Metadata = {
  title: {
    default: "Admin",
    template: "%s · GameList Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="bg-background min-h-svh">
      <header className="border-border/70 bg-background/85 sticky top-0 z-40 border-b backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <BrandLogo />
          <Badge variant="secondary" className="gap-1">
            <Shield className="size-3" />
            Admin
          </Badge>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              className="text-muted-foreground hover:text-foreground hidden items-center gap-1.5 text-sm transition-colors sm:inline-flex"
            >
              <ArrowLeft className="size-3.5" />
              Back to site
            </Link>
            <AuthMenu />
          </div>
        </div>
        <div className="border-border/60 overflow-x-auto border-t px-3 lg:hidden">
          <AdminNav horizontal />
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <aside className="hidden w-48 shrink-0 lg:block">
          <AdminNav />
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
