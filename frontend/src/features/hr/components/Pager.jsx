import { Button } from "@/components/ui/button";

/** Server-side pager for lists larger than one request. */
export function Pager({ meta, onPage }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-3 text-sm">
      <span className="text-muted-foreground">
        {meta.total} records · page {meta.page} of {meta.pages}
      </span>
      <Button variant="outline" size="sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
        Previous
      </Button>
      <Button variant="outline" size="sm" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>
        Next
      </Button>
    </div>
  );
}
