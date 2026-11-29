"use client";

import Link from "next/link";
import { LogIn, Menu, UserPlus } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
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

export function MobileNav() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="border-l-border/70 bg-background w-[min(20rem,88vw)] p-0"
      >
        <SheetHeader className="border-border/70 border-b px-5 py-4 text-left">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">GameList site navigation</SheetDescription>
          <BrandLogo />
        </SheetHeader>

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
        </nav>

        <div className="border-border/70 mt-auto flex flex-col gap-2 border-t p-4">
          <SheetClose asChild>
            <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
              <LogIn />
              Log in
            </Link>
          </SheetClose>
          <SheetClose asChild>
            <Link href="/register" className={cn(buttonVariants({ variant: "default" }), "w-full")}>
              <UserPlus />
              Create account
            </Link>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}
