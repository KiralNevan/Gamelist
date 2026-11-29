import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminGameEditForm } from "@/components/admin/admin-game-edit-form";
import { AdminGameLifecycleActions } from "@/components/admin/admin-game-lifecycle-actions";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Badge } from "@/components/ui/badge";
import { getAdminGame } from "@/lib/services/admin/games";

export const metadata: Metadata = { title: "Edit game" };
export const dynamic = "force-dynamic";

export default async function AdminGameEditPage({ params }: PageProps<"/admin/games/[id]">) {
  const { id } = await params;
  const game = await getAdminGame(id);

  if (!game) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        kicker="Catalog"
        title={game.name}
        description={`${game.slug} · RAWG ${game.rawgId ?? "—"} · ${game.counts.libraryEntries} library entries · ${game.counts.reviews} reviews`}
        actions={
          <AdminGameLifecycleActions
            game={{
              id: game.id,
              slug: game.slug,
              name: game.name,
              isHidden: game.isHidden,
            }}
          />
        }
      />

      <div className="flex flex-wrap gap-2">
        {game.isHidden ? (
          <Badge variant="secondary">Hidden</Badge>
        ) : (
          <Badge variant="outline">Public</Badge>
        )}
        {game.hiddenAt ? (
          <span className="text-muted-foreground text-xs">
            Hidden {new Date(game.hiddenAt).toLocaleString()}
          </span>
        ) : null}
        <span className="text-muted-foreground text-xs">
          Updated {new Date(game.updatedAt).toLocaleString()}
        </span>
      </div>

      {game.genres.length > 0 || game.platforms.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {game.genres.map((genre) => (
            <Badge key={genre.id} variant="secondary">
              {genre.name}
            </Badge>
          ))}
          {game.platforms.map((platform) => (
            <Badge key={platform.id} variant="outline">
              {platform.name}
            </Badge>
          ))}
        </div>
      ) : null}

      <AdminGameEditForm game={game} />
    </div>
  );
}
