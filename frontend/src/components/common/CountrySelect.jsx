import {
  COUNTRIES,
  DEFAULT_COUNTRY_CODE,
  getCountryByCode,
  getCountryByName,
  getCountryFlag,
} from "@/data/countries";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

function resolveCountry(value) {
  if (!value) return getCountryByCode(DEFAULT_COUNTRY_CODE);
  return getCountryByName(value) || getCountryByCode(value) || null;
}

export function CountrySelect({
  id,
  value,
  onChange,
  disabled = false,
  placeholder = "Select country",
  className,
}) {
  const selected = resolveCountry(value);
  const selectedCode = selected?.code;

  return (
    <Select
      value={selectedCode}
      onValueChange={(code) => {
        const country = getCountryByCode(code);
        onChange?.(country?.name || "");
      }}
      disabled={disabled}
    >
      <SelectTrigger id={id} className={cn("w-full", className)}>
        <SelectValue placeholder={placeholder}>
          {selected ? (
            <span className="flex items-center gap-2">
              <span aria-hidden>{getCountryFlag(selected.code)}</span>
              <span>{selected.name}</span>
            </span>
          ) : undefined}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {COUNTRIES.map((country) => (
          <SelectItem key={country.code} value={country.code}>
            <span className="flex items-center gap-2">
              <span aria-hidden className="text-base leading-none">
                {getCountryFlag(country.code)}
              </span>
              <span>{country.name}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
