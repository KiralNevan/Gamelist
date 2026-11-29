"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Save } from "lucide-react";
import { toast } from "sonner";
import { updateAdminGame } from "@/lib/actions/admin/games";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Game = {
  id: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  backgroundUrl: string | null;
  releasedAt: string | null;
  metacritic: number | null;
};

export function AdminGameEditForm({ game }: { game: Game }) {
  const router = useRouter();
  const [name, setName] = useState(game.name);
  const [description, setDescription] = useState(game.description ?? "");
  const [coverUrl, setCoverUrl] = useState(game.coverUrl ?? "");
  const [backgroundUrl, setBackgroundUrl] = useState(game.backgroundUrl ?? "");
  const [releasedAt, setReleasedAt] = useState(game.releasedAt ?? "");
  const [metacritic, setMetacritic] = useState(game.metacritic?.toString() ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setSaving(true);

    const input = {
      gameId: game.id,
      name,
      description: description.trim() || null,
      coverUrl: coverUrl.trim() || null,
      backgroundUrl: backgroundUrl.trim() || null,
      releasedAt: releasedAt || null,
      metacritic: metacritic.trim() === "" ? null : Number(metacritic),
    };

    const result = await updateAdminGame(input);

    if (!result.ok) {
      setFieldErrors(result.error.fieldErrors ?? {});
      toast.error(result.error.message);
      setSaving(false);
      return;
    }

    toast.success("Game updated.");
    setSaving(false);
    router.refresh();
  }

  return (
    <Card className="border-border/70 bg-card/40">
      <CardHeader>
        <CardTitle>Metadata</CardTitle>
        <CardDescription>Image URLs must use media.rawg.io. Every save is audited.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <label htmlFor="admin-game-name" className="text-sm font-medium">
              Name
            </label>
            <Input
              id="admin-game-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-9"
            />
            {fieldErrors.name?.[0] ? (
              <p className="text-destructive text-xs">{fieldErrors.name[0]}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="admin-cover" className="text-sm font-medium">
                Cover URL
              </label>
              <Input
                id="admin-cover"
                value={coverUrl}
                onChange={(event) => setCoverUrl(event.target.value)}
                placeholder="https://media.rawg.io/..."
                className="h-9"
              />
              {fieldErrors.coverUrl?.[0] ? (
                <p className="text-destructive text-xs">{fieldErrors.coverUrl[0]}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <label htmlFor="admin-background" className="text-sm font-medium">
                Background URL
              </label>
              <Input
                id="admin-background"
                value={backgroundUrl}
                onChange={(event) => setBackgroundUrl(event.target.value)}
                placeholder="https://media.rawg.io/..."
                className="h-9"
              />
              {fieldErrors.backgroundUrl?.[0] ? (
                <p className="text-destructive text-xs">{fieldErrors.backgroundUrl[0]}</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="admin-released" className="text-sm font-medium">
                Release date
              </label>
              <Input
                id="admin-released"
                type="date"
                value={releasedAt}
                onChange={(event) => setReleasedAt(event.target.value)}
                className="h-9"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="admin-metacritic" className="text-sm font-medium">
                Metacritic
              </label>
              <Input
                id="admin-metacritic"
                type="number"
                min={0}
                max={100}
                value={metacritic}
                onChange={(event) => setMetacritic(event.target.value)}
                className="h-9"
              />
              {fieldErrors.metacritic?.[0] ? (
                <p className="text-destructive text-xs">{fieldErrors.metacritic[0]}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="admin-description" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="admin-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="min-h-40 resize-y"
              maxLength={20000}
            />
            {fieldErrors.description?.[0] ? (
              <p className="text-destructive text-xs">{fieldErrors.description[0]}</p>
            ) : null}
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? <LoaderCircle className="animate-spin" /> : <Save />}
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
