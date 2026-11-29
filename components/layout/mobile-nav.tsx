"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LibraryBig, LogIn, LogOut, Menu, Settings, Shield, UserPlus } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/games", label: "Games" },
] as const;

function initials(name: string, username: string) {
  const source = (name || username).trim();
  return source.slice(0, 2).toUpperCase() || "GL";
}

export function MobileNav() {
  const router = useRouter();
  const { data } = authClient.useSession();
  const user = data?.user;
  const username = user?.username ?? user?.name ?? "";
  const role = (user as { role?: string } | undefined)?.role;

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="border-l-border/70 bg-background flex w-[min(20rem,88vw)] flex-col p-0"
      >
        <SheetHeader className="border-border/70 border-b px-5 py-4 text-left">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">GameList site navigation</SheetDescription>
          <BrandLogo />
        </SheetHeader>

        {user ? (
          <div className="border-border/70 flex items-center gap-3 border-b px-5 py-4">
            <Avatar className="border-border/70 size-9 border">
              {user.image ? <AvatarImage src={user.image} alt="" /> : null}
              <AvatarFallback className="bg-primary text-primary-foreground text-[0.65rem] font-semibold">
                {initials(user.name, username)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="text-muted-foreground truncate text-xs">@{username}</p>
            </div>
          </div>
        ) : null}

        <nav aria-label="Mobile primary" className="flex flex-col gap-1 p-3">
          {links.map((link) => (
            <SheetClose asChild key={link.href}>
              <Link
                href={link.href}
                className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
              >
                {link.label}
              </Link>
            </SheetClose>
          ))}

          {user ? (
            <>
              <SheetClose asChild>
                <Link
                  href="/library"
                  className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
                >
                  <LibraryBig className="size-4" />
                  My library
                </Link>
              </SheetClose>
              <SheetClose asChild>
                <Link
                  href="/settings"
                  className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
                >
                  <Settings className="size-4" />
                  Settings
                </Link>
              </SheetClose>
              {role === "admin" ? (
                <SheetClose asChild>
                  <Link
                    href="/admin"
                    className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
                  >
                    <Shield className="size-4" />
                    Admin
                  </Link>
                </SheetClose>
              ) : null}
            </>
          ) : null}
        </nav>

        <div className="border-border/70 mt-auto border-t p-4">
          {user ? (
            <Button variant="outline" className="w-full" onClick={() => void handleSignOut()}>
              <LogOut />
              Log out
            </Button>
          ) : (
            <div className="flex flex-col gap-2">
              <SheetClose asChild>
                <Link
                  href="/login"
                  className={cn(buttonVariants({ variant: "outline" }), "w-full")}
                >
                  <LogIn />
                  Log in
                </Link>
              </SheetClose>
              <SheetClose asChild>
                <Link
                  href="/register"
                  className={cn(buttonVariants({ variant: "default" }), "w-full")}
                >
                  <UserPlus />
                  Create account
                </Link>
              </SheetClose>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
