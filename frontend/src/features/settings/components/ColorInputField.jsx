import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LIGHT_TOKENS } from "@/styles/tokens";

function toHexColor(value) {
  if (/^#[0-9A-Fa-f]{6}$/.test(value)) return value;
  return LIGHT_TOKENS["--primary"];
}

export function ColorInputField({ id, label, value, onChange }) {
  const pickerValue = toHexColor(value);

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={pickerValue}
          onChange={(event) => onChange(event.target.value)}
          className="size-9 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
          aria-label={`${label} color picker`}
        />
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 font-mono text-xs"
          placeholder="Hex or OKLCH value"
        />
      </div>
    </div>
  );
}
