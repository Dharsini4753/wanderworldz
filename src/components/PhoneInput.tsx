import { getPhoneCountry, normalizeNational, PHONE_COUNTRIES, validatePhone } from "@/lib/phone";

export interface PhoneInputChange {
  countryCode: string;
  nationalNumber: string;
}

export function PhoneInput({
  value,
  countryCode,
  onChange,
  id = "phone-number",
  disabled = false,
  hasError = false,
  showValidationMessage = true,
}: {
  value: string;
  countryCode: string;
  onChange: (value: PhoneInputChange) => void;
  id?: string;
  disabled?: boolean;
  hasError?: boolean;
  showValidationMessage?: boolean;
}) {
  const country = getPhoneCountry(countryCode);
  const national = normalizeNational(value, countryCode);
  const validation = validatePhone(countryCode, national);
  const lengthHint =
    country.minLength === country.maxLength
      ? `${country.minLength} digits`
      : `${country.minLength}-${country.maxLength} digits`;

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 gap-2">
        <label className="sr-only" htmlFor={`${id}-country`}>
          Country calling code
        </label>
        <select
          id={`${id}-country`}
          aria-label="Country calling code"
          value={countryCode}
          disabled={disabled}
          onChange={(event) => onChange({ countryCode: event.target.value, nationalNumber: "" })}
          className="w-[42%] min-w-0 rounded-xl border border-border bg-background px-2 py-3 text-sm outline-hidden focus:border-accent sm:w-[45%]"
        >
          {PHONE_COUNTRIES.map((item) => (
            <option key={item.isoCode} value={item.isoCode}>
              {item.name} (+{item.dialCode})
            </option>
          ))}
        </select>
        <label className="min-w-0 flex-1">
          <span className="sr-only">Phone number</span>
          <input
            id={id}
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder={country.example}
            value={national}
            disabled={disabled}
            onChange={(event) =>
              onChange({
                countryCode,
                nationalNumber: normalizeNational(event.target.value, countryCode).slice(
                  0,
                  country.maxLength,
                ),
              })
            }
            aria-invalid={hasError || (national.length > 0 && !validation.valid)}
            className={`w-full min-w-0 rounded-xl border bg-background px-3 py-3 text-sm outline-hidden transition focus:border-accent ${hasError ? "border-red-600 ring-2 ring-red-600/15 focus:border-red-600" : "border-border"}`}
          />
        </label>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        Expected: {lengthHint}. Example: {country.example}
      </p>
      {showValidationMessage && national.length > 0 && !validation.valid && (
        <p role="alert" className="mt-1 text-xs font-medium text-destructive">
          {validation.message}
        </p>
      )}
    </div>
  );
}
