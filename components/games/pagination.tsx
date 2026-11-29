import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

function pageHref(
  basePath: string,
  params: Record<string, string | undefined>,
  page: number,
  pageParam: string,
) {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }

  if (page > 1) query.set(pageParam, String(page));

  const queryString = query.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

export function Pagination({
  page,
  totalPages,
  basePath,
  params,
  pageParam = "page",
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params: Record<string, string | undefined>;
  pageParam?: string;
}) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination"
      className="border-border/60 mt-10 flex items-center justify-between gap-4 border-t pt-6"
    >
      <Button asChild={page > 1} variant="outline" size="sm" disabled={page <= 1}>
        {page > 1 ? (
          <Link href={pageHref(basePath, params, page - 1, pageParam)}>
            <ChevronLeft />
            Previous
          </Link>
        ) : (
          <span>
            <ChevronLeft />
            Previous
          </span>
        )}
      </Button>

      <p className="text-muted-foreground text-xs">
        Page <span className="text-foreground">{page}</span> of {totalPages}
      </p>

      <Button asChild={page < totalPages} variant="outline" size="sm" disabled={page >= totalPages}>
        {page < totalPages ? (
          <Link href={pageHref(basePath, params, page + 1, pageParam)}>
            Next
            <ChevronRight />
          </Link>
        ) : (
          <span>
            Next
            <ChevronRight />
          </span>
        )}
      </Button>
    </nav>
  );
}
