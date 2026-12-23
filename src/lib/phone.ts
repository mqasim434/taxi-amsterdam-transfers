import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

const ZONE_COUNTRY: Record<string, CountryCode> = {
  "Europe/Amsterdam": "NL",
  "Europe/Brussels": "BE",
  "Europe/Paris": "FR",
  "Europe/Berlin": "DE",
  "Europe/London": "GB",
  "Europe/Istanbul": "TR",
};

export function defaultPhoneCountry(): CountryCode {
  const countries = new Set(getCountries());
  const pick = (value?: string | null) => {
    const iso = value?.toUpperCase() as CountryCode | undefined;
    return iso && countries.has(iso) ? iso : null;
  };
  if (typeof navigator !== "undefined") {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const lang of langs) {
      try {
        const region = new Intl.Locale(lang).maximize().region;
        const found = pick(region);
        if (found) return found;
      } catch {
        const found = pick(lang.split("-")[1]);
        if (found) return found;
      }
    }
  }
  if (typeof Intl !== "undefined") {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const found = pick(ZONE_COUNTRY[zone]);
    if (found) return found;
  }
  return "NL";
}

export function flagEmoji(iso: string) {
  return iso
    ? iso
        .toUpperCase()
        .split("")
        .map((c) => String.fromCodePoint(127397 + c.charCodeAt(0)))
        .join("")
    : "🌐";
}

export function callingCode(iso: string) {
  try {
    return getCountryCallingCode(iso as CountryCode);
  } catch {
    return "";
  }
}

export function countryOptions(lang = "en") {
  const names = new Intl.DisplayNames([lang], { type: "region" });
  return getCountries()
    .map((iso) => ({
      iso,
      code: getCountryCallingCode(iso),
      name: names.of(iso) ?? iso,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, lang, { sensitivity: "base" }));
}

export function groupedCountries(lang = "en") {
  const groups = new Map<string, ReturnType<typeof countryOptions>>();
  for (const entry of countryOptions(lang)) {
    const letter = entry.name[0]?.toLocaleUpperCase(lang) ?? "#";
    const list = groups.get(letter) ?? [];
    list.push(entry);
    groups.set(letter, list);
  }
  return Array.from(groups, ([letter, entries]) => ({ letter, entries }));
}

export function toE164(country: string, phone: string) {
  const parsed = parsePhoneNumberFromString(phone, country as CountryCode);
  return parsed?.isValid() ? parsed.number : null;
}

export function isValidPhone(country: string, phone: string) {
  return !!toE164(country, phone);
}

export function formatNational(country: string, phone: string) {
  const parsed = parsePhoneNumberFromString(phone, country as CountryCode);
  return parsed?.formatNational() ?? phone;
}
