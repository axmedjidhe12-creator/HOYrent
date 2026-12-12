import {
  COUNTRIES,
  DEFAULT_DIAL_CODE,
  getCountryByDialCode,
} from "@/data/countries";

export function parsePhoneNumber(value, defaultDialCode = DEFAULT_DIAL_CODE) {
  if (!value) {
    return { dialCode: defaultDialCode, number: "" };
  }

  const raw = String(value).trim();
  const normalized = raw.startsWith("+") ? raw : `+${raw.replace(/\D/g, "")}`;
  const sorted = [...COUNTRIES].sort(
    (a, b) => b.dialCode.length - a.dialCode.length
  );

  for (const country of sorted) {
    if (normalized.startsWith(country.dialCode)) {
      return {
        dialCode: country.dialCode,
        number: normalized
          .slice(country.dialCode.length)
          .replace(/\D/g, ""),
      };
    }
  }

  return {
    dialCode: defaultDialCode,
    number: normalized.replace(/\D/g, ""),
  };
}

export function formatPhoneNumber(dialCode, number) {
  const digits = String(number || "").replace(/\D/g, "");
  if (!digits) return "";
  const code = dialCode || DEFAULT_DIAL_CODE;
  return `${code}${digits}`;
}

export function getDialCodeCountry(dialCode) {
  return getCountryByDialCode(dialCode) || getCountryByDialCode(DEFAULT_DIAL_CODE);
}
