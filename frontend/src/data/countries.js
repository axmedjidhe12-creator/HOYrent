export const DEFAULT_COUNTRY_CODE = "ET";
export const DEFAULT_DIAL_CODE = "+251";

export const COUNTRIES = [
  { code: "ET", name: "Ethiopia", dialCode: "+251" },
  { code: "SO", name: "Somalia", dialCode: "+252" },
  { code: "DJ", name: "Djibouti", dialCode: "+253" },
  { code: "KE", name: "Kenya", dialCode: "+254" },
  { code: "TZ", name: "Tanzania", dialCode: "+255" },
  { code: "UG", name: "Uganda", dialCode: "+256" },
  { code: "ER", name: "Eritrea", dialCode: "+291" },
  { code: "SD", name: "Sudan", dialCode: "+249" },
  { code: "SS", name: "South Sudan", dialCode: "+211" },
  { code: "RW", name: "Rwanda", dialCode: "+250" },
  { code: "EG", name: "Egypt", dialCode: "+20" },
  { code: "SA", name: "Saudi Arabia", dialCode: "+966" },
  { code: "AE", name: "United Arab Emirates", dialCode: "+971" },
  { code: "QA", name: "Qatar", dialCode: "+974" },
  { code: "KW", name: "Kuwait", dialCode: "+965" },
  { code: "OM", name: "Oman", dialCode: "+968" },
  { code: "BH", name: "Bahrain", dialCode: "+973" },
  { code: "YE", name: "Yemen", dialCode: "+967" },
  { code: "IN", name: "India", dialCode: "+91" },
  { code: "CN", name: "China", dialCode: "+86" },
  { code: "JP", name: "Japan", dialCode: "+81" },
  { code: "KR", name: "South Korea", dialCode: "+82" },
  { code: "GB", name: "United Kingdom", dialCode: "+44" },
  { code: "FR", name: "France", dialCode: "+33" },
  { code: "DE", name: "Germany", dialCode: "+49" },
  { code: "IT", name: "Italy", dialCode: "+39" },
  { code: "ES", name: "Spain", dialCode: "+34" },
  { code: "NL", name: "Netherlands", dialCode: "+31" },
  { code: "SE", name: "Sweden", dialCode: "+46" },
  { code: "NO", name: "Norway", dialCode: "+47" },
  { code: "CH", name: "Switzerland", dialCode: "+41" },
  { code: "TR", name: "Turkey", dialCode: "+90" },
  { code: "US", name: "United States", dialCode: "+1" },
  { code: "CA", name: "Canada", dialCode: "+1" },
  { code: "AU", name: "Australia", dialCode: "+61" },
  { code: "NZ", name: "New Zealand", dialCode: "+64" },
  { code: "ZA", name: "South Africa", dialCode: "+27" },
  { code: "NG", name: "Nigeria", dialCode: "+234" },
  { code: "GH", name: "Ghana", dialCode: "+233" },
];

export function getCountryFlag(code) {
  if (!code || code.length !== 2) return "🌍";
  return String.fromCodePoint(
    ...code
      .toUpperCase()
      .split("")
      .map((char) => 127397 + char.charCodeAt(0))
  );
}

export function getCountryByName(name) {
  return COUNTRIES.find(
    (country) => country.name.toLowerCase() === String(name || "").toLowerCase()
  );
}

export function getCountryByCode(code) {
  return COUNTRIES.find((country) => country.code === code);
}

export function getCountryByDialCode(dialCode) {
  return COUNTRIES.find((country) => country.dialCode === dialCode);
}

export const DIAL_CODE_OPTIONS = COUNTRIES.reduce((acc, country) => {
  if (!acc.some((item) => item.dialCode === country.dialCode)) {
    acc.push(country);
  }
  return acc;
}, []);
