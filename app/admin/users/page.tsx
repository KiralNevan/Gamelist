import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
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
import { requireAdmin } from "@/lib/auth-guard";
import { listAdminUsers } from "@/lib/services/admin/users";

export const metadata: Metadata = { title: "Users" };
export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const q = first(params.q)?.trim().slice(0, 100) ?? "";
  const page = Math.max(1, Number(first(params.page)) || 1);
  const banned = first(params.banned) === "1" ? true : undefined;
  const result = await listAdminUsers({ q: q || undefined, page, banned });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        kicker="People"
        title="Users"
        description="Emails stay inside user detail. Ban and role actions are audited and protected against self-lockout."
        actions={
          <>
            <Button asChild size="sm" variant={banned ? "secondary" : "outline"}>
              <Link href="/admin/users?banned=1">Banned only</Link>
            </Button>
            <Button asChild size="sm" variant={banned ? "outline" : "secondary"}>
              <Link href="/admin/users">All users</Link>
            </Button>
          </>
        }
      />

      <form action="/admin/users" method="get" className="flex flex-col gap-2 sm:flex-row">
        {banned ? <input type="hidden" name="banned" value="1" /> : null}
        <div className="relative flex-1">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search username, name, or email…"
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
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Library</TableHead>
                <TableHead>Reviews</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">View</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <p className="text-sm font-medium">
                      {user.username}
                      {user.id === admin.id ? (
                        <span className="text-muted-foreground ml-2 text-xs">(you)</span>
                      ) : null}
                    </p>
                    <p className="text-muted-foreground text-xs">{user.name}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.banned ? "destructive" : "outline"}>
                      {user.banned ? "Banned" : "Active"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">{user.counts.libraryEntries}</TableCell>
                  <TableCell className="text-xs">{user.counts.reviews}</TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="ghost" size="xs">
                      <Link href={`/admin/users/${user.id}`}>View</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {result.items.length === 0 ? (
          <p className="text-muted-foreground p-8 text-center text-sm">
            No users matched this view.
          </p>
        ) : null}
      </div>

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        basePath="/admin/users"
        params={{ q, banned: banned ? "1" : undefined }}
      />
    </div>
  );
}
