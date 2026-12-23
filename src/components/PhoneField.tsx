import { useMemo } from "react";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { callingCode, flagEmoji, formatNational, groupedCountries } from "../lib/phone";
import { copy } from "../lib/copy";
import { ChevronDownIcon } from "./Icons";

export function PhoneField({
  id,
  label,
  country,
  onCountryChange,
  value,
  onChange,
  invalid,
}: {
  id: string;
  label: string;
  country: string;
  onCountryChange: (iso: string) => void;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  const groups = groupedCountries("en");
  const selected = groups.flatMap((g) => g.entries).find((e) => e.iso === country);
  const placeholder = useMemo(() => formatNational(country, "612345678") || "", [country]);

  const handleChange = (next: string) => {
    if (next.trim().startsWith("+")) {
      const parsed = parsePhoneNumberFromString(next);
      if (parsed?.country && parsed.isValid()) {
        onCountryChange(parsed.country);
        onChange(parsed.formatNational());
        return;
      }
    }
    onChange(next);
  };

  return (
    <div className="flex gap-2">
      <div className="relative flex h-12 shrink-0 items-center gap-1.5 rounded-md border border-input px-3 font-mono text-sm focus-within:ring-1 focus-within:ring-ring">
        <span aria-hidden="true">{flagEmoji(country)}</span>
        <span aria-hidden="true">+{callingCode(country)}</span>
        <ChevronDownIcon className="h-3.5 w-3.5 text-muted-foreground" />
        <select
          className="absolute inset-0 cursor-pointer text-base opacity-0"
          aria-label={copy.chooseCountry}
          value={country}
          onChange={(e) => onCountryChange(e.target.value)}
        >
          <optgroup label={copy.countriesSelected}>
            <option value={country}>
              {selected ? `${flagEmoji(selected.iso)} +${selected.code} ${selected.name}` : `+${callingCode(country)}`}
            </option>
          </optgroup>
          {groups.map((group) => (
            <optgroup key={group.letter} label={group.letter}>
              {group.entries.map((entry) => (
                <option key={entry.iso} value={entry.iso}>
                  {flagEmoji(entry.iso)} +{entry.code} {entry.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="relative min-w-0 flex-1">
        <input
          type="tel"
          className="peer flex h-12 w-full rounded-md border border-input bg-transparent px-3 pb-1 pt-5 font-mono text-base transition-colors placeholder:text-transparent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:placeholder:text-muted-foreground aria-[invalid=true]:border-destructive md:text-sm"
          autoComplete="tel"
          inputMode="tel"
          id={id}
          placeholder={placeholder || " "}
          value={value}
          aria-invalid={invalid || undefined}
          onChange={(e) => handleChange(e.target.value)}
        />
        <label
          className="pointer-events-none absolute start-3 top-1/2 z-10 origin-left -translate-y-1/2 font-mono text-xs font-medium text-muted-foreground transition-all peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:text-foreground peer-[:not(:placeholder-shown)]:top-1.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px]"
          htmlFor={id}
        >
          {label}
        </label>
      </div>
    </div>
  );
}