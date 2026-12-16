import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority";

import { Children } from "react"

import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-md border border-transparent text-sm font-medium whitespace-nowrap transition-colors select-none active:not-aria-[haspopup]:translate-y-px data-disabled:pointer-events-none aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active data-disabled:bg-disabled data-disabled:text-disabled-foreground",
        outline:
          "border-border-strong bg-transparent text-foreground hover:bg-muted-surface active:bg-muted-surface-active aria-expanded:bg-muted-surface data-disabled:border-border data-disabled:text-disabled-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-active aria-expanded:bg-secondary aria-expanded:text-secondary-foreground data-disabled:bg-disabled data-disabled:text-disabled-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground active:bg-muted-surface-active aria-expanded:bg-muted aria-expanded:text-foreground data-disabled:text-disabled-foreground",
        destructive:
          "bg-danger-solid text-danger-solid-foreground hover:bg-danger-solid-hover active:bg-danger-solid-active data-disabled:bg-disabled data-disabled:text-disabled-foreground",
        link: "text-accent-text underline-offset-4 hover:underline data-disabled:text-disabled-foreground",
      },
      // Every size that stands on its own grows to a 44px target on touch screens.
      size: {
        default:
          "h-(--brand-control-height) pointer-coarse:min-h-11 gap-1.5 px-(--brand-control-padding-x) text-(length:--brand-control-text) has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 px-3 pointer-coarse:min-h-11 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-1.5 px-4 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-(--brand-control-height) pointer-coarse:size-11",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 pointer-coarse:size-11 in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/** While loading the spinner lies over the label, so the button keeps its width. */
const BUSY =
  "text-transparent! [&>[data-slot=spinner]]:absolute [&>[data-slot=spinner]]:text-foreground-secondary"

/** Put a <Spinner /> next to the label while the action runs; the button marks itself as busy. */
function Button({
  className,
  variant = "default",
  size = "default",
  children,
  ...props
}) {
  const busy = Children.toArray(children).some((child) => child.type === Spinner)
  return (
    <ButtonPrimitive
      data-slot="button"
      aria-busy={busy || undefined}
      className={cn(buttonVariants({ variant, size, className }), busy && BUSY)}
      {...props}>
      {children}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants }
