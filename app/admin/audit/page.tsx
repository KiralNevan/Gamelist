import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Pagination } from "@/components/games/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ADMIN_ACTIONS, listAuditLogs } from "@/lib/services/audit";

export const metadata: Metadata = { title: "Audit log" };
export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const actionOptions = Object.values(ADMIN_ACTIONS);
const targetTypes = ["game", "user", "review"] as const;

export default async function AdminAuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const params = await searchParams;
  const page = Math.max(1, Number(first(params.page)) || 1);
  const action = first(params.action) ?? "";
  const targetType = first(params.targetType) ?? "";
  const result = await listAuditLogs({
    page,
    action: action || undefined,
    targetType: targetType || undefined,
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        kicker="Accountability"
        title="Audit log"
        description="Insert-only record of every admin mutation. Metadata contains IDs and reasons, never private notes or review bodies."
      />

      <form
        action="/admin/audit"
        method="get"
        className="border-border/70 bg-card/40 grid gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_180px_auto]"
      >
        <select
          name="action"
          defaultValue={action}
          aria-label="Filter by action"
          className="border-input bg-background/60 focus-visible:ring-ring/50 h-9 rounded-lg border px-3 text-sm outline-none focus-visible:ring-3"
        >
          <option value="">All actions</option>
          {actionOptions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <select
          name="targetType"
          defaultValue={targetType}
          aria-label="Filter by target type"
          className="border-input bg-background/60 focus-visible:ring-ring/50 h-9 rounded-lg border px-3 text-sm outline-none focus-visible:ring-3"
        >
          <option value="">All targets</option>
          {targetTypes.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <Button type="submit" variant="outline" className="h-9">
          Filter
        </Button>
      </form>

      <div className="border-border/70 overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Admin</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Metadata</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                    {new Date(entry.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-xs">@{entry.admin.username}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{entry.action}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    {entry.targetType}
                    <br />
                    <span className="text-muted-foreground">{entry.targetId}</span>
                  </TableCell>
                  <TableCell className="max-w-64">
                    {entry.metadata ? (
                      <details>
                        <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-xs">
                          View metadata
                        </summary>
                        <pre className="bg-muted/40 mt-2 max-h-40 overflow-auto rounded-md p-2 text-[0.65rem] whitespace-pre-wrap">
                          {JSON.stringify(entry.metadata, null, 2)}
                        </pre>
                      </details>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {result.items.length === 0 ? (
          <p className="text-muted-foreground p-8 text-center text-sm">
            No audit entries matched this view.
          </p>
        ) : null}
      </div>

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        basePath="/admin/audit"
        params={{ action, targetType }}
      />
    </div>
  );
}
