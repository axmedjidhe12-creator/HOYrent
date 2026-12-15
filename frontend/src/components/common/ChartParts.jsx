import { BrandLogo } from "@/components/common/BrandLogo";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

/** Stands where a chart would be when there is nothing to draw. */
export function ChartEmpty({ title = "No data yet", description, className }) {
  return (
    <div
      className={cn(
        "flex min-h-40 flex-col items-center justify-center gap-3 rounded-md bg-background-subtle px-4 py-8 text-center",
        className
      )}
    >
      <BrandLogo className="h-12! w-auto!" alt="" />
      <div>
        <p className="text-sm font-semibold">{title}</p>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
    </div>
  );
}

/** Filter pills; the chosen one is filled navy. `options`: [{ value, label }] */
export function FilterPills({ value, onChange, options, className, ...props }) {
  return (
    <ToggleGroup
      multiple={false}
      value={[value]}
      onValueChange={([next]) => onChange(next ?? options[0].value)}
      variant="outline"
      spacing={1}
      className={className}
      {...props}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="rounded-full px-4 aria-pressed:border-secondary aria-pressed:bg-secondary aria-pressed:text-secondary-foreground dark:aria-pressed:border-border-strong"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
