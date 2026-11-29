import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Gamepad2, MessageSquareText, ShieldAlert, Users } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAdminDashboard } from "@/lib/services/admin/dashboard";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

const stats = [
  {
    key: "games",
    label: "Games",
    detail: "in catalog",
    icon: Gamepad2,
  },
  {
    key: "users",
    label: "Users",
    detail: "registered",
    icon: Users,
  },
  {
    key: "reviews",
    label: "Reviews",
    detail: "total",
    icon: MessageSquareText,
  },
  {
    key: "libraryEntries",
    label: "Library entries",
    detail: "tracked games",
    icon: Gamepad2,
  },
] as const;

export default async function AdminDashboardPage() {
  const data = await getAdminDashboard();

  return (
    <div className="space-y-8">
      <AdminPageHeader
        kicker="Admin Core"
        title="Dashboard"
        description="A small console for the catalog, the people using it, and the content that needs a second look."
        actions={
          <Button asChild size="sm">
            <Link href="/admin/games">Manage games</Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.key} className="border-border/70 bg-card/40 rounded-xl border p-4">
              <Icon className="text-primary size-4" />
              <p className="mt-3 text-2xl font-semibold tracking-tight">
                {data[stat.key].toLocaleString()}
              </p>
              <p className="text-muted-foreground text-xs">
                {stat.label} · {stat.detail}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link
          href="/admin/games?hidden=1"
          className="border-border/70 bg-card/40 hover:border-primary/30 flex items-center justify-between rounded-xl border p-4 transition-colors"
        >
          <div>
            <p className="text-sm font-medium">Hidden games</p>
            <p className="text-muted-foreground mt-1 text-xs">
              {data.hiddenGames} currently hidden
            </p>
          </div>
          <ArrowRight className="text-muted-foreground size-4" />
        </Link>
        <Link
          href="/admin/users?banned=1"
          className="border-border/70 bg-card/40 hover:border-primary/30 flex items-center justify-between rounded-xl border p-4 transition-colors"
        >
          <div>
            <p className="text-sm font-medium">Banned users</p>
            <p className="text-muted-foreground mt-1 text-xs">{data.bannedUsers} active bans</p>
          </div>
          <ShieldAlert className="text-muted-foreground size-4" />
        </Link>
        <Link
          href="/admin/reviews?hidden=1"
          className="border-border/70 bg-card/40 hover:border-primary/30 flex items-center justify-between rounded-xl border p-4 transition-colors"
        >
          <div>
            <p className="text-sm font-medium">Hidden reviews</p>
            <p className="text-muted-foreground mt-1 text-xs">{data.hiddenReviews} moderated</p>
          </div>
          <ArrowRight className="text-muted-foreground size-4" />
        </Link>
      </div>

      <section>
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-semibold tracking-[-0.025em]">
              Recent audit activity
            </h2>
            <p className="text-muted-foreground mt-1 text-xs">
              Insert-only record of admin mutations.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/audit">
              Open audit log
              <ArrowRight />
            </Link>
          </Button>
        </div>

        {data.recentAudit.length > 0 ? (
          <div className="border-border/70 divide-border/60 mt-4 divide-y overflow-hidden rounded-xl border">
            {data.recentAudit.map((entry) => (
              <div
                key={entry.id}
                className="bg-card/30 flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">{entry.action}</p>
                  <p className="text-muted-foreground mt-0.5 truncate text-xs">
                    {entry.admin.username} · {entry.targetType} · {entry.targetId}
                  </p>
                </div>
                <p className="text-muted-foreground shrink-0 text-xs">
                  {new Intl.DateTimeFormat("en", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(entry.createdAt))}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="border-border/70 bg-card/30 text-muted-foreground mt-4 rounded-xl border p-6 text-center text-sm">
            No admin actions yet.
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">Admin Core only</Badge>
        <Badge variant="outline">Audit insert-only</Badge>
        <Badge variant="outline">No impersonation</Badge>
      </div>
    </div>
  );
}
