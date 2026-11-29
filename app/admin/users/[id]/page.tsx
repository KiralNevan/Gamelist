import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminUserActions } from "@/components/admin/admin-user-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth-guard";
import { getAdminUser } from "@/lib/services/admin/users";

export const metadata: Metadata = { title: "User detail" };
export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const admin = await requireAdmin();
  const user = await getAdminUser(id);

  if (!user) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        kicker="People"
        title={user.name}
        description={`@${user.username} · joined ${new Date(user.createdAt).toLocaleDateString()}`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href={`/users/${user.username}`} target="_blank">
                <ExternalLink />
                Public profile
              </Link>
            </Button>
            <AdminUserActions
              user={{
                id: user.id,
                username: user.username,
                role: user.role,
                banned: user.banned,
              }}
              isSelf={user.id === admin.id}
            />
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Badge variant={user.role === "admin" ? "default" : "secondary"}>{user.role}</Badge>
        <Badge variant={user.banned ? "destructive" : "outline"}>
          {user.banned ? "Banned" : "Active"}
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <p className="text-muted-foreground text-xs">Email (admin only)</p>
          <p className="mt-1 text-sm font-medium break-all">{user.email}</p>
        </div>
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <p className="text-muted-foreground text-xs">Library / Reviews</p>
          <p className="mt-1 text-sm font-medium">
            {user.counts.libraryEntries} entries · {user.counts.reviews} reviews
          </p>
        </div>
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <p className="text-muted-foreground text-xs">Created</p>
          <p className="mt-1 text-sm font-medium">{new Date(user.createdAt).toLocaleString()}</p>
        </div>
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <p className="text-muted-foreground text-xs">Ban</p>
          {user.banned ? (
            <div className="mt-1 space-y-1 text-sm">
              <p className="font-medium">Banned</p>
              <p className="text-muted-foreground text-xs">
                {user.banReason ?? "No reason recorded."}
              </p>
              {user.banExpires ? (
                <p className="text-muted-foreground text-xs">
                  Expires {new Date(user.banExpires).toLocaleString()}
                </p>
              ) : (
                <p className="text-muted-foreground text-xs">Permanent</p>
              )}
            </div>
          ) : (
            <p className="mt-1 text-sm font-medium">Not banned</p>
          )}
        </div>
      </div>

      <p className="text-muted-foreground text-xs">
        Private library notes are never shown in the admin console.
      </p>
    </div>
  );
}
