export interface PhoneCountry {
  name: string;
  isoCode: string;
  dialCode: string;
  minLength: number;
  maxLength: number;
  mobilePattern?: RegExp;
  example: string;
  trunkPrefix?: boolean;
}

export const PHONE_COUNTRIES: PhoneCountry[] = [
  {
    name: "India",
    isoCode: "IN",
    dialCode: "91",
    minLength: 10,
    maxLength: 10,
    mobilePattern: /^[6-9]/,
    example: "9876543210",
    trunkPrefix: true,
  },
  {
    name: "United States",
    isoCode: "US",
    dialCode: "1",
    minLength: 10,
    maxLength: 10,
    example: "2025550123",
  },
  {
    name: "Canada",
    isoCode: "CA",
    dialCode: "1",
    minLength: 10,
    maxLength: 10,
    example: "4165550123",
  },
  {
    name: "United Kingdom",
    isoCode: "GB",
    dialCode: "44",
    minLength: 10,
    maxLength: 10,
    example: "7400123456",
    trunkPrefix: true,
  },
  {
    name: "United Arab Emirates",
    isoCode: "AE",
    dialCode: "971",
    minLength: 9,
    maxLength: 9,
    mobilePattern: /^5/,
    example: "501234567",
    trunkPrefix: true,
  },
  {
    name: "Singapore",
    isoCode: "SG",
    dialCode: "65",
    minLength: 8,
    maxLength: 8,
    mobilePattern: /^[89]/,
    example: "81234567",
  },
  {
    name: "Sri Lanka",
    isoCode: "LK",
    dialCode: "94",
    minLength: 9,
    maxLength: 9,
    example: "771234567",
    trunkPrefix: true,
  },
  {
    name: "Nepal",
    isoCode: "NP",
    dialCode: "977",
    minLength: 10,
    maxLength: 10,
    example: "9841234567",
    trunkPrefix: true,
  },
  {
    name: "Bhutan",
    isoCode: "BT",
    dialCode: "975",
    minLength: 8,
    maxLength: 8,
    example: "17123456",
    trunkPrefix: true,
  },
  {
    name: "Malaysia",
    isoCode: "MY",
    dialCode: "60",
    minLength: 9,
    maxLength: 10,
    example: "123456789",
    trunkPrefix: true,
  },
  {
    name: "Thailand",
    isoCode: "TH",
    dialCode: "66",
    minLength: 9,
    maxLength: 9,
    example: "812345678",
    trunkPrefix: true,
  },
  {
    name: "Indonesia",
    isoCode: "ID",
    dialCode: "62",
    minLength: 9,
    maxLength: 12,
    example: "812345678",
    trunkPrefix: true,
  },
  {
    name: "Japan",
    isoCode: "JP",
    dialCode: "81",
    minLength: 10,
    maxLength: 10,
    example: "9012345678",
    trunkPrefix: true,
  },
  {
    name: "Australia",
    isoCode: "AU",
    dialCode: "61",
    minLength: 9,
    maxLength: 9,
    example: "412345678",
    trunkPrefix: true,
  },
  {
    name: "Germany",
    isoCode: "DE",
    dialCode: "49",
    minLength: 10,
    maxLength: 11,
    example: "1512345678",
    trunkPrefix: true,
  },
  {
    name: "France",
    isoCode: "FR",
    dialCode: "33",
    minLength: 9,
    maxLength: 9,
    example: "612345678",
    trunkPrefix: true,
  },
  {
    name: "Maldives",
    isoCode: "MV",
    dialCode: "960",
    minLength: 7,
    maxLength: 7,
    example: "7712345",
  },
];

const FALLBACK_COUNTRY: PhoneCountry = {
  name: "Other",
  isoCode: "ZZ",
  dialCode: "",
  minLength: 7,
  maxLength: 15,
  example: "1234567",
};

export function getPhoneCountry(countryCode: string): PhoneCountry {
  return (
    PHONE_COUNTRIES.find((country) => country.isoCode === countryCode.toUpperCase()) ?? {
      ...FALLBACK_COUNTRY,
      isoCode: countryCode.toUpperCase() || FALLBACK_COUNTRY.isoCode,
    }
  );
}

export function normalizeNational(input: string, countryCode = "IN"): string {
  const country = getPhoneCountry(countryCode);
  let digits = input.replace(/\D/g, "");
  if (
    country.dialCode &&
    digits.startsWith(country.dialCode) &&
    digits.length > country.maxLength
  ) {
    const withoutDialCode = digits.slice(country.dialCode.length);
    if (
      withoutDialCode.length >= country.minLength &&
      withoutDialCode.length <= country.maxLength
    ) {
      digits = withoutDialCode;
    }
  }
  if (country.trunkPrefix && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function validatePhone(
  countryCode: string,
  input: string,
): { valid: boolean; message: string } {
  const country = getPhoneCountry(countryCode);
  const digits = normalizeNational(input, countryCode);
  const lengthValid = digits.length >= country.minLength && digits.length <= country.maxLength;
  const startsValid = !country.mobilePattern || country.mobilePattern.test(digits);
  if (lengthValid && startsValid) return { valid: true, message: "" };

  const expectedLength =
    country.minLength === country.maxLength
      ? `${country.minLength}-digit`
      : `${country.minLength} to ${country.maxLength}-digit`;
  const countryLabel =
    country.isoCode === "IN"
      ? "Indian"
      : country.isoCode === "AE"
        ? "UAE"
        : country.isoCode === "SG"
          ? "Singaporean"
          : country.name;
  const startRule =
    country.isoCode === "IN"
      ? " starting with 6, 7, 8 or 9"
      : country.isoCode === "AE"
        ? " starting with 5"
        : country.isoCode === "SG"
          ? " starting with 8 or 9"
          : "";
  return {
    valid: false,
    message: `Enter a ${expectedLength} ${countryLabel} mobile number${startRule}.`,
  };
}

export function toE164(countryCode: string, input: string): string {
  const country = getPhoneCountry(countryCode);
  const national = normalizeNational(input, countryCode);
  if (!national) return "";
  return `+${country.dialCode}${national}`;
}

export function formatForDisplay(e164: string): string {
  const digits = e164.replace(/\D/g, "");
  const country = [...PHONE_COUNTRIES]
    .sort((a, b) => b.dialCode.length - a.dialCode.length)
    .find((item) => digits.startsWith(item.dialCode));
  if (!country) return e164;
  const national = digits.slice(country.dialCode.length);
  if (country.isoCode === "IN" && national.length === 10) {
    return `+${country.dialCode} ${national.slice(0, 5)} ${national.slice(5)}`;
  }
  return `+${country.dialCode} ${national}`;
}

export function readStoredPhone(
  phone: string,
  countryCode?: string,
): {
  countryCode: string;
  nationalNumber: string;
  e164: string;
} {
  const rawDigits = phone.replace(/\D/g, "");
  const match = countryCode
    ? getPhoneCountry(countryCode)
    : rawDigits.length === 10
      ? getPhoneCountry("IN")
      : ([...PHONE_COUNTRIES]
          .sort((a, b) => b.dialCode.length - a.dialCode.length)
          .find((country) => rawDigits.startsWith(country.dialCode)) ?? getPhoneCountry("IN"));
  const code = countryCode ?? match.isoCode;
  const nationalNumber = normalizeNational(phone, code);
  return {
    countryCode: code,
    nationalNumber,
    e164: toE164(code, nationalNumber),
  };
}
