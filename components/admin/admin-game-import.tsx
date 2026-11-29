"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Download, LoaderCircle, Search } from "lucide-react";
import { toast } from "sonner";
import { importAdminRawgGame, searchAdminRawgGames } from "@/lib/actions/admin/games";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type RawgResult = {
  rawgId: number;
  name: string;
  slug: string;
  released: string | null;
  coverUrl: string | null;
  rating: number;
  metacritic: number | null;
};

export function AdminGameImport() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RawgResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [searched, setSearched] = useState(false);

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearching(true);
    setSearched(true);
    const result = await searchAdminRawgGames({ query });

    if (!result.ok) {
      toast.error(result.error.message);
      setSearching(false);
      return;
    }

    setResults(result.data);
    setSearching(false);
  }

  async function handleImport(rawgId: number) {
    setImportingId(rawgId);
    const result = await importAdminRawgGame({ rawgId });

    if (!result.ok) {
      toast.error(result.error.message);
      setImportingId(null);
      return;
    }

    toast.success(`Imported ${result.data.name}.`);
    setImportingId(null);
    router.push(`/admin/games/${result.data.id}`);
  }

  return (
    <Card className="border-border/70 bg-card/40">
      <CardHeader>
        <CardTitle>Import one game</CardTitle>
        <CardDescription>
          Search RAWG and import a single title. Bulk import is out of scope.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={handleSearch}>
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search RAWG…"
            className="h-9 flex-1"
            aria-label="Search RAWG"
          />
          <Button type="submit" disabled={searching || query.trim().length < 2}>
            {searching ? <LoaderCircle className="animate-spin" /> : <Search />}
            Search
          </Button>
        </form>

        {results.length > 0 ? (
          <div className="divide-border/60 border-border/60 divide-y rounded-xl border">
            {results.map((game) => (
              <div key={game.rawgId} className="bg-background/40 flex items-center gap-3 p-3">
                <div className="bg-muted relative h-12 w-16 shrink-0 overflow-hidden rounded-md">
                  {game.coverUrl ? (
                    <Image src={game.coverUrl} alt="" fill sizes="64px" className="object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{game.name}</p>
                  <p className="text-muted-foreground text-xs">
                    RAWG {game.rating?.toFixed(1) ?? "—"} · {game.released ?? "Unknown"} · ID{" "}
                    {game.rawgId}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={importingId !== null}
                  onClick={() => void handleImport(game.rawgId)}
                >
                  {importingId === game.rawgId ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <Download />
                  )}
                  Import
                </Button>
              </div>
            ))}
          </div>
        ) : null}

        {searched && !searching && results.length === 0 ? (
          <p className="text-muted-foreground text-xs">No RAWG results.</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
