import * as React from "react";
import { plural } from "@/lib/plural";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  LayoutGridIcon,
  LayoutListIcon,
  PrinterIcon,
  SearchIcon,
  SlidersHorizontalIcon,
} from "lucide-react";

import { useIsMobile } from "@/hooks/use-mobile";
import { useBranding } from "@/hooks/useBranding";
import { DOOR_PATH, MARK_PATH, splitBrandName } from "@/lib/logoMark";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { translate } from "@/i18n/translate";
import { LIGHT_TOKENS } from "@/styles/tokens";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 30, 40, 50];

function getPrintableColumns(table) {
  return table
    .getAllLeafColumns()
    .filter((column) => column.getIsVisible() && !isActionColumn(column));
}

function getPrintCellValue(column, row) {
  const rowData = row.original;
  if (column.columnDef.meta?.printValue) {
    return column.columnDef.meta.printValue(rowData);
  }

  const accessorKey = column.columnDef.accessorKey;
  if (accessorKey) {
    const value = accessorKey
      .split(".")
      .reduce((acc, key) => (acc == null ? acc : acc[key]), rowData);
    if (value != null && value !== "") return String(value);
  }

  return "—";
}

const NUMBER_TEXT = /^#?-?(?:0|[1-9][\d,]*)(?:\.\d+)?%?(?: [A-Z]{3})?$/;

/**
 * Columns holding only numbers or amounts, which line up on the right.
 * `meta.numeric` decides for a column this reads wrongly.
 */
function getNumericColumnIds(table) {
  const rows = table.getCoreRowModel().rows.slice(0, 50);
  const numeric = table.getAllLeafColumns().filter((column) => {
    if (column.columnDef.meta?.numeric != null) return column.columnDef.meta.numeric;
    // Identifiers are digits, not quantities.
    if (isActionColumn(column) || /(^|_)(id|phone|code|number)$/i.test(column.id)) return false;
    const values = rows
      .map((row) => String(getPrintCellValue(column, row) ?? "").trim())
      .filter((value) => value && value !== "—");
    return values.length > 0 && values.every((value) => NUMBER_TEXT.test(value));
  });
  return new Set(numeric.map((column) => column.id));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** The logo at the top of a printed page: always the version for white paper. */
function printLogo({ appName, logoUrl }) {
  const name = splitBrandName(appName);
  const mark = logoUrl
    ? `<img src="${escapeHtml(logoUrl)}" alt="">`
    : `<svg viewBox="0 0 103 166" aria-hidden="true"><path fill="${LIGHT_TOKENS["--brand-navy"]}" d="${MARK_PATH}"/><path fill="${LIGHT_TOKENS["--brand-orange"]}" d="${DOOR_PATH}"/></svg>`;
  const label = name ? `${name[0]}<span>${name[1]}</span>` : escapeHtml(appName);
  return `<div class="logo">${mark}<strong>${label}</strong></div>`;
}

function printDataTable({ title, columns, rows, branding }) {
  const headerCells = columns
    .map((column) => `<th>${escapeHtml(translate(getColumnHeaderLabel(column)))}</th>`)
    .join("");
  const bodyRows = rows
    .map((row) => {
      const cells = columns
        .map((column) => `<td>${escapeHtml(translate(getPrintCellValue(column, row)))}</td>`)
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html>
  <head>
    <title>${escapeHtml(translate(title))}</title>
    <style>
      body { font-family: Arial, sans-serif; margin: 24px; color: ${LIGHT_TOKENS["--foreground"]}; }
      h1 { font-size: 20px; margin: 0 0 8px; }
      .logo { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; font-size: 20px; color: ${LIGHT_TOKENS["--brand-navy"]}; }
      .logo svg, .logo img { height: 36px; width: auto; }
      .logo span { color: ${LIGHT_TOKENS["--brand-orange"]}; }
      p { margin: 0 0 16px; color: ${LIGHT_TOKENS["--foreground-secondary"]}; font-size: 12px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { border: 1px solid ${LIGHT_TOKENS["--border"]}; padding: 8px 10px; text-align: left; vertical-align: top; }
      th { background: ${LIGHT_TOKENS["--muted-surface"]}; }
      tr:nth-child(even) td { background: ${LIGHT_TOKENS["--background-subtle"]}; }
      @media print {
        body { margin: 0; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
      }
    </style>
  </head>
  <body>
    ${printLogo(branding)}
    <h1>${escapeHtml(translate(title))}</h1>
    <p>${escapeHtml(translate(`Printed on ${new Date().toLocaleString()}`))}</p>
    <table>
      <thead><tr>${headerCells}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
  </body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const printFrame = iframe.contentWindow;
  if (!printFrame) {
    document.body.removeChild(iframe);
    return;
  }

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  printFrame.document.open();
  printFrame.document.write(html);
  printFrame.document.close();

  const triggerPrint = () => {
    printFrame.focus();
    printFrame.print();
    window.setTimeout(cleanup, 1000);
  };

  if (printFrame.document.readyState === "complete") {
    triggerPrint();
  } else {
    iframe.onload = triggerPrint;
  }
}

/** Finds a row by its value, or by the text shown for it in the chosen language. */
function matchesSearch(row, columnId, search) {
  const value = String(row.getValue(columnId) ?? "");
  const wanted = String(search).toLowerCase();
  return [value, translate(value)].some((text) => text.toLowerCase().includes(wanted));
}

/** The same column with the text its cells return in the chosen language. */
function translateColumn(column) {
  if (column.columns) return { ...column, columns: column.columns.map(translateColumn) };
  const render = column.cell ?? ((context) => context.renderValue()?.toString() ?? null);
  if (typeof render !== "function") return column;
  return { ...column, cell: (context) => translate(render(context)) };
}

function getColumnHeaderLabel(column) {
  const header = column.columnDef.header;
  if (typeof header === "string") return header;
  if (column.columnDef.meta?.label) return column.columnDef.meta.label;
  return column.id.replace(/_/g, " ");
}

function isActionColumn(column) {
  return (
    column.id === "actions" || column.columnDef.meta?.gridRole === "actions"
  );
}

function isGridHiddenColumn(column) {
  return column.columnDef.meta?.gridHidden === true;
}

function DataTableGridView({ table, renderCard }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {table.getRowModel().rows.map((row) => {
        const visibleCells = row
          .getVisibleCells()
          .filter(
            (cell) =>
              !isActionColumn(cell.column) && !isGridHiddenColumn(cell.column)
          );
        const actionCell = row
          .getVisibleCells()
          .find((cell) => isActionColumn(cell.column));
        const primaryCell =
          visibleCells.find(
            (cell) => cell.column.columnDef.meta?.gridPrimary === true
          ) ?? visibleCells[0];
        const detailCells = visibleCells.filter(
          (cell) => cell.id !== primaryCell?.id
        );

        if (renderCard) {
          const actions = actionCell
            ? flexRender(actionCell.column.columnDef.cell, actionCell.getContext())
            : null;
          return (
            <React.Fragment key={row.id}>{renderCard(row.original, actions)}</React.Fragment>
          );
        }

        return (
          <Card
            key={row.id}
            size="sm"
            className="transition-colors hover:border-border-strong"
          >
            {(primaryCell || actionCell) && (
              <CardHeader className="pb-2">
                {primaryCell ? (
                  <CardTitle className="min-w-0 truncate text-sm">
                    {flexRender(
                      primaryCell.column.columnDef.cell,
                      primaryCell.getContext()
                    )}
                  </CardTitle>
                ) : null}
                {actionCell ? (
                  <CardAction className="self-center">
                    {flexRender(
                      actionCell.column.columnDef.cell,
                      actionCell.getContext()
                    )}
                  </CardAction>
                ) : null}
              </CardHeader>
            )}
            {detailCells.length > 0 ? (
              <CardContent className="grid grid-cols-2 gap-x-4 gap-y-3">
                {detailCells.map((cell) => {
                  const isFullWidth = cell.column.columnDef.meta?.gridFull;
                  return (
                    <div
                      key={cell.id}
                      className={cn(
                        "flex flex-col gap-0.5",
                        isFullWidth && "col-span-2"
                      )}
                    >
                      <span className="text-xs font-medium text-muted-foreground first-letter:uppercase">
                        {getColumnHeaderLabel(cell.column)}
                      </span>
                      <div className="text-sm wrap-break-word tabular-nums">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}

/**
 * Reusable, schema-driven data table built on TanStack Table + shadcn UI.
 *
 * @param {Array} columns TanStack column definitions.
 * @param {Array} data Row data.
 * @param {boolean} loading Whether the data is loading.
 * @param {boolean} searchable Whether to show the global search input.
 * @param {string} searchPlaceholder Placeholder for the search input.
 * @param {React.ReactNode} toolbar Extra content rendered on the right of the toolbar.
 * @param {string} emptyMessage Message displayed when there are no rows.
 * @param {number} pageSize Initial page size.
 * @param {boolean} collapseOnMobile Show one card per row on phones instead of a wide table.
 * @param {boolean} enableViewToggle Whether to show the table/grid view toggle.
 * @param {boolean} enablePrint Whether to show the print button.
 * @param {"default"|"compact"} density 48px or 40px rows.
 * @param {(row: object, actions: React.ReactNode) => React.ReactNode} renderCard Own card for the grid view.
 * @param {string} printTitle Title used in the print view.
 */
export function DataTable({
  columns,
  data = [],
  loading = false,
  searchable = true,
  searchPlaceholder = "Search...",
  toolbar = null,
  emptyMessage = "No records found.",
  pageSize = 10,
  enableColumnSelection = true,
  enableViewToggle = true,
  enablePrint = true,
  printTitle = "Report",
  defaultView = "table",
  density = "default",
  collapseOnMobile = false,
  renderCard,
}) {
  const branding = useBranding();
  const rowsPerPageId = React.useId();
  const [sorting, setSorting] = React.useState([]);
  const [globalFilter, setGlobalFilter] = React.useState("");
  const [columnVisibility, setColumnVisibility] = React.useState({});
  const isMobile = useIsMobile();
  const [chosenView, setViewMode] = React.useState(null);
  const viewMode = chosenView ?? (collapseOnMobile && isMobile ? "grid" : defaultView);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize,
  });

  // A cell that returns plain text does not pass through the JSX runtime.
  const shownColumns = React.useMemo(() => columns.map(translateColumn), [columns]);

  const table = useReactTable({
    data,
    columns: shownColumns,
    state: { sorting, globalFilter, columnVisibility, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: matchesSearch,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const numericColumns = getNumericColumnIds(table);

  const handlePrint = () => {
    const printableColumns = getPrintableColumns(table);
    const rows = table.getFilteredRowModel().rows;
    if (!printableColumns.length || !rows.length) return;

    printDataTable({
      title: printTitle,
      columns: printableColumns,
      rows,
      branding,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {(searchable || toolbar || enableViewToggle || enableColumnSelection || enablePrint) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {searchable ? (
            <div className="relative w-full sm:max-w-xs">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={globalFilter ?? ""}
                onChange={(event) => setGlobalFilter(event.target.value)}
                placeholder={searchPlaceholder}
                className="pl-8"
              />
            </div>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {enableViewToggle ? (
              <ToggleGroup
                multiple={false}
                value={viewMode ? [viewMode] : []}
                onValueChange={(value) => {
                  setViewMode(value[0] ?? "table");
                }}
                variant="outline"
                size="sm"
                spacing={0}
              >
                <ToggleGroupItem value="table" aria-label="Table view">
                  <LayoutListIcon />
                </ToggleGroupItem>
                <ToggleGroupItem value="grid" aria-label="Grid view">
                  <LayoutGridIcon />
                </ToggleGroupItem>
              </ToggleGroup>
            ) : null}
            {enableColumnSelection ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline" size="sm">
                      <SlidersHorizontalIcon />
                      Columns
                    </Button>
                  }
                />
                <DropdownMenuContent align="end" className="w-44">
                  {table
                    .getAllLeafColumns()
                    .filter((column) => column.getCanHide())
                    .map((column) => (
                      <DropdownMenuCheckboxItem
                        key={column.id}
                        checked={column.getIsVisible()}
                        onCheckedChange={(value) =>
                          column.toggleVisibility(Boolean(value))
                        }
                      >
                        {typeof column.columnDef.header === "string"
                          ? column.columnDef.header
                          : column.id}
                      </DropdownMenuCheckboxItem>
                    ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
            {enablePrint ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                disabled={loading || table.getFilteredRowModel().rows.length === 0}
              >
                <PrinterIcon />
                Print
              </Button>
            ) : null}
            {toolbar}
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex h-32 items-center justify-center rounded-lg border">
          <Spinner />
        </div>
      ) : viewMode === "grid" ? (
        table.getRowModel().rows.length ? (
          <DataTableGridView table={table} renderCard={renderCard} />
        ) : (
          <div className="flex h-32 items-center justify-center rounded-lg border text-muted-foreground">
            {emptyMessage}
          </div>
        )
      ) : (
        <div className="surface-card overflow-hidden">
          <Table density={density}>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={cn(numericColumns.has(header.column.id) && "text-right")}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={cn(numericColumns.has(cell.column.id) && "text-right")}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-32 text-center text-muted-foreground"
                  >
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {!loading && table.getFilteredRowModel().rows.length > 0 && (
        <div className="flex items-center justify-between">
          <div className="hidden flex-1 text-sm text-muted-foreground lg:flex">
            {plural(table.getFilteredRowModel().rows.length, "row")} total.
          </div>
          <div className="flex w-full items-center gap-8 lg:w-fit">
            <div className="hidden items-center gap-2 lg:flex">
              <Label htmlFor={rowsPerPageId} className="text-sm font-medium">
                Rows per page
              </Label>
              <Select
                value={`${table.getState().pagination.pageSize}`}
                onValueChange={(value) => {
                  table.setPageSize(Number(value));
                }}
                items={PAGE_SIZE_OPTIONS.map((size) => ({
                  label: `${size}`,
                  value: `${size}`,
                }))}
              >
                <SelectTrigger size="sm" className="w-20" id={rowsPerPageId}>
                  <SelectValue
                    placeholder={table.getState().pagination.pageSize}
                  />
                </SelectTrigger>
                <SelectContent side="top">
                  <SelectGroup>
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <SelectItem key={size} value={`${size}`}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex w-fit items-center justify-center text-sm font-medium">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {table.getPageCount()}
            </div>
            <div className="ml-auto flex items-center gap-2 lg:ml-0">
              <Button
                variant="outline"
                className="hidden size-8 lg:flex"
                size="icon"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Go to first page</span>
                <ChevronsLeftIcon />
              </Button>
              <Button
                variant="outline"
                className="size-8"
                size="icon"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Go to previous page</span>
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="outline"
                className="size-8"
                size="icon"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Go to next page</span>
                <ChevronRightIcon />
              </Button>
              <Button
                variant="outline"
                className="hidden size-8 lg:flex"
                size="icon"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Go to last page</span>
                <ChevronsRightIcon />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
