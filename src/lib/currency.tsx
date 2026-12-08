import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export const CURRENCIES = [
  { code: "INR", symbol: "₹", label: "Indian rupee", rate: 83, locale: "en-IN" },
  { code: "USD", symbol: "$", label: "US dollar", rate: 1, locale: "en-US" },
  { code: "EUR", symbol: "€", label: "Euro", rate: 0.92, locale: "de-DE" },
  { code: "GBP", symbol: "£", label: "British pound", rate: 0.79, locale: "en-GB" },
  { code: "JPY", symbol: "¥", label: "Japanese yen", rate: 149, locale: "ja-JP" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export function convertCurrency(amountUsd: number, code: CurrencyCode) {
  const currency = CURRENCIES.find((item) => item.code === code) ?? CURRENCIES[1];
  return Math.round(amountUsd * currency.rate);
}

export function formatCurrency(amountUsd: number, code: CurrencyCode, digits = 0) {
  const currency = CURRENCIES.find((item) => item.code === code) ?? CURRENCIES[1];
  return new Intl.NumberFormat(currency.locale, {
    style: "currency",
    currency: currency.code,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(digits ? amountUsd * currency.rate : convertCurrency(amountUsd, code));
}

type CurrencyContextValue = {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  money: (amountUsd: number, digits?: number) => string;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<CurrencyCode>("INR");
  const value = useMemo(
    () => ({ currency, setCurrency, money: (amountUsd: number, digits?: number) => formatCurrency(amountUsd, currency, digits) }),
    [currency],
  );
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error("useCurrency must be used inside CurrencyProvider");
  return context;
}
