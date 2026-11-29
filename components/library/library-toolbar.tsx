import Link from "next/link";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const sortOptions = [
  { value: "recent", label: "Recently updated" },
  { value: "name", label: "Name A–Z" },
  { value: "rating", label: "Highest rated" },
  { value: "hours", label: "Most hours" },
] as const;

export function LibraryToolbar({ q, sort, status }: { q: string; sort: string; status: string }) {
  return (
    <form
      action="/library"
      method="get"
      className="border-border/70 bg-card/40 flex flex-col gap-2 rounded-2xl border p-3 sm:flex-row"
    >
      {status ? <input type="hidden" name="status" value={status} /> : null}

      <div className="relative flex-1">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search your library…"
          aria-label="Search your library"
          className="bg-background/60 h-9 pl-9"
        />
      </div>

      <select
        name="sort"
        defaultValue={sort}
        aria-label="Sort library"
        className="border-input bg-background/60 focus-visible:border-ring focus-visible:ring-ring/50 h-9 rounded-lg border px-3 text-sm outline-none focus-visible:ring-3"
      >
        {sortOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <div className="flex gap-2">
        <Button type="submit" className="h-9">
          Apply
        </Button>
        {q || sort !== "recent" ? (
          <Button asChild variant="ghost" className="h-9">
            <Link href={status ? `/library?status=${status}` : "/library"}>
              <X />
              Clear
            </Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}
