import * as React from "react";
import {
  DIAL_CODE_OPTIONS,
  getCountryFlag,
} from "@/data/countries";
import {
  formatPhoneNumber,
  getDialCodeCountry,
  parsePhoneNumber,
} from "@/utils/phone";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function PhoneNumberField({
  id,
  value,
  onChange,
  disabled = false,
  placeholder = "Phone number",
  className,
}) {
  const parsed = React.useMemo(() => parsePhoneNumber(value), [value]);
  const [dialCode, setDialCode] = React.useState(parsed.dialCode);
  const [number, setNumber] = React.useState(parsed.number);

  // Follow the value when it changes from outside.
  const [shown, setShown] = React.useState(parsed);
  if (shown.dialCode !== parsed.dialCode || shown.number !== parsed.number) {
    setShown(parsed);
    setDialCode(parsed.dialCode);
    setNumber(parsed.number);
  }

  const emitChange = (nextDialCode, nextNumber) => {
    onChange?.(formatPhoneNumber(nextDialCode, nextNumber));
  };

  const dialCountry = getDialCodeCountry(dialCode);

  return (
    <div className={cn("flex gap-2", className)}>
      <Select
        value={dialCode}
        onValueChange={(nextDialCode) => {
          setDialCode(nextDialCode);
          emitChange(nextDialCode, number);
        }}
        disabled={disabled}
      >
        <SelectTrigger className="w-[140px] shrink-0" aria-label="Country code">
          <SelectValue>
            <span className="flex items-center gap-2">
              <span aria-hidden>{getCountryFlag(dialCountry?.code)}</span>
              <span>{dialCode}</span>
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {DIAL_CODE_OPTIONS.map((country) => (
            <SelectItem key={`${country.code}-${country.dialCode}`} value={country.dialCode}>
              <span className="flex items-center gap-2">
                <span aria-hidden className="text-base leading-none">
                  {getCountryFlag(country.code)}
                </span>
                <span>{country.dialCode}</span>
                <span className="text-muted-foreground">{country.name}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        id={id}
        type="tel"
        inputMode="numeric"
        value={number}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => {
          const nextNumber = event.target.value.replace(/\D/g, "");
          setNumber(nextNumber);
          emitChange(dialCode, nextNumber);
        }}
      />
    </div>
  );
}
