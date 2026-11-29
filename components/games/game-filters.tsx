"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type FilterOption = { name: string; slug: string };

const sortOptions = [
  { value: "popular", label: "Popular" },
  { value: "rawg_rating", label: "RAWG rating" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name A–Z" },
] as const;

export function GameFilters({
  genres,
  platforms,
}: {
  genres: FilterOption[];
  platforms: FilterOption[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const queryParam = searchParams.get("q") ?? "";
  const [search, setSearch] = useState(queryParam);

  useEffect(() => {
    if (search === queryParam) {
      return;
    }

    const timer = window.setTimeout(() => {
      updateParam("q", search.trim() || null);
    }, 300);

    return () => window.clearTimeout(timer);
    // updateParam is stable enough for this local URL-state control.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, queryParam]);

  function updateParam(name: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());

    if (value) {
      params.set(name, value);
    } else {
      params.delete(name);
    }

    params.delete("page");
    const next = params.toString();

    startTransition(() => {
      router.push(next ? `${pathname}?${next}` : pathname, {
        scroll: false,
      });
    });
  }

  const hasFilters = Boolean(
    searchParams.get("q") ||
    searchParams.get("genre") ||
    searchParams.get("platform") ||
    (searchParams.get("sort") && searchParams.get("sort") !== "popular"),
  );

  return (
    <div
      className={`border-border/70 bg-card/40 rounded-2xl border p-3 transition-opacity ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <div className="grid gap-2 lg:grid-cols-[1fr_180px_180px_180px_auto]">
        <div className="relative">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search the catalog…"
            aria-label="Search games"
            className="bg-background/60 h-10 pl-9"
          />
        </div>

        <Select
          value={searchParams.get("genre") ?? "all"}
          onValueChange={(value) => updateParam("genre", value === "all" ? null : value)}
        >
          <SelectTrigger aria-label="Filter by genre" className="h-10 w-full">
            <SelectValue placeholder="All genres" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All genres</SelectItem>
            {genres.map((genre) => (
              <SelectItem key={genre.slug} value={genre.slug}>
                {genre.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={searchParams.get("platform") ?? "all"}
          onValueChange={(value) => updateParam("platform", value === "all" ? null : value)}
        >
          <SelectTrigger aria-label="Filter by platform" className="h-10 w-full">
            <SelectValue placeholder="All platforms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All platforms</SelectItem>
            {platforms.map((platform) => (
              <SelectItem key={platform.slug} value={platform.slug}>
                {platform.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={searchParams.get("sort") ?? "popular"}
          onValueChange={(value) => updateParam("sort", value === "popular" ? null : value)}
        >
          <SelectTrigger aria-label="Sort games" className="h-10 w-full">
            <SlidersHorizontal className="text-muted-foreground size-3.5" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="ghost"
          className="h-10"
          disabled={!hasFilters}
          onClick={() => {
            setSearch("");
            startTransition(() => router.push(pathname, { scroll: false }));
          }}
        >
          <X />
          Reset
        </Button>
      </div>
    </div>
  );
}
