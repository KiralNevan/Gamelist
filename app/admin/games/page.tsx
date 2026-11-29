import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminGameImport } from "@/components/admin/admin-game-import";
import { AdminGameRowActions } from "@/components/admin/admin-game-row-actions";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Pagination } from "@/components/games/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listAdminGames } from "@/lib/services/admin/games";

export const metadata: Metadata = { title: "Games" };
export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminGamesPage({ searchParams }: PageProps<"/admin/games">) {
  const params = await searchParams;
  const q = first(params.q)?.trim().slice(0, 100) ?? "";
  const page = Math.max(1, Number(first(params.page)) || 1);
  const hidden = first(params.hidden) === "1" ? true : undefined;

  const result = await listAdminGames({ q: q || undefined, page, hidden });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        kicker="Catalog"
        title="Games"
        description="Import one RAWG title, edit metadata, and hide content without deleting its history."
        actions={
          <>
            <Button asChild size="sm" variant={hidden ? "secondary" : "outline"}>
              <Link href="/admin/games?hidden=1">Hidden only</Link>
            </Button>
            <Button asChild size="sm" variant={hidden ? "outline" : "secondary"}>
              <Link href="/admin/games">All games</Link>
            </Button>
          </>
        }
      />

      <AdminGameImport />

      <form action="/admin/games" method="get" className="flex flex-col gap-2 sm:flex-row">
        {hidden ? <input type="hidden" name="hidden" value="1" /> : null}
        <div className="relative flex-1">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search games…"
            className="bg-background/60 h-9 pl-9"
          />
        </div>
        <Button type="submit" variant="outline" className="h-9">
          Search
        </Button>
      </form>

      <div className="border-border/70 overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Game</TableHead>
                <TableHead>RAWG</TableHead>
                <TableHead>Library</TableHead>
                <TableHead>Reviews</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((game) => (
                <TableRow key={game.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div className="bg-muted relative h-10 w-8 shrink-0 overflow-hidden rounded">
                        {game.coverUrl ? (
                          <Image
                            src={game.coverUrl}
                            alt=""
                            fill
                            sizes="32px"
                            className="object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="max-w-56 truncate text-sm font-medium">{game.name}</p>
                        <p className="text-muted-foreground max-w-56 truncate text-xs">
                          {game.slug}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {game.rawgId ?? "—"}
                  </TableCell>
                  <TableCell className="text-xs">{game.counts.libraryEntries}</TableCell>
                  <TableCell className="text-xs">{game.counts.reviews}</TableCell>
                  <TableCell>
                    {game.isHidden ? (
                      <Badge variant="secondary">Hidden</Badge>
                    ) : (
                      <Badge variant="outline">Public</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <AdminGameRowActions game={game} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {result.items.length === 0 ? (
          <p className="text-muted-foreground p-8 text-center text-sm">
            No games matched this view.
          </p>
        ) : null}
      </div>

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        basePath="/admin/games"
        params={{ q, hidden: hidden ? "1" : undefined }}
      />
    </div>
  );
}
