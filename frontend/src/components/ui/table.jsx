"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/** A table that scrolls sideways and holds no control needs its own tab stop, or the keyboard cannot reach it. */
function watchScroll(container) {
  if (!container) return
  const observer = new ResizeObserver(() => {
    const scrolls = container.scrollWidth > container.clientWidth
    if (scrolls && !container.querySelector("a, button, input, select, textarea")) container.tabIndex = 0
    else container.removeAttribute("tabindex")
  })
  observer.observe(container)
  observer.observe(container.firstElementChild)
  return () => observer.disconnect()
}

/** density="compact" gives 40px rows instead of 48px. */
function Table({
  className,
  density = "default",
  ...props
}) {
  return (
    <div ref={watchScroll} data-slot="table-container" className="relative w-full overflow-x-auto">
      <table
        data-slot="table"
        data-density={density}
        className={cn("group/table w-full caption-bottom text-sm tabular-nums", className)}
        {...props} />
    </div>
  );
}

function TableHeader({
  className,
  ...props
}) {
  return (
    <thead
      data-slot="table-header"
      className={cn("bg-background-subtle [&_tr]:border-b", className)}
      {...props} />
  );
}

function TableBody({
  className,
  ...props
}) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props} />
  );
}

function TableFooter({
  className,
  ...props
}) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn("border-t bg-background-subtle font-medium [&>tr]:last:border-b-0", className)}
      {...props} />
  );
}

function TableRow({
  className,
  ...props
}) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-muted has-aria-expanded:bg-muted data-[state=selected]:bg-muted",
        className
      )}
      {...props} />
  );
}

function TableHead({
  className,
  ...props
}) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-11 px-3 text-left align-middle text-[13px] font-semibold whitespace-nowrap text-foreground-secondary [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props} />
  );
}

function TableCell({
  className,
  ...props
}) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "h-12 px-3 py-1.5 align-middle group-data-[density=compact]/table:h-10 group-data-[density=compact]/table:py-1 whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props} />
  );
}

function TableCaption({
  className,
  ...props
}) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props} />
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
