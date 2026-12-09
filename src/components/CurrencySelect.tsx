import { toast } from "sonner";
import { CURRENCIES, useCurrency, type CurrencyCode } from "@/lib/currency";

export function CurrencySelect({ dark = false }: { dark?: boolean }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <label className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-2 text-xs font-semibold transition hover:border-accent focus-within:border-accent ${dark ? "border-hero-foreground/20 bg-hero-foreground/10 text-hero-foreground" : "border-border bg-card text-foreground"}`}>
      <span className="sr-only">Display currency</span>
      <select
        aria-label="Display currency"
        value={currency}
        onChange={(event) => {
          const next = event.target.value as CurrencyCode;
          setCurrency(next);
          toast.success(`Display currency set to ${next}`);
        }}
        className="cursor-pointer bg-transparent outline-hidden"
      >
        {CURRENCIES.map((item) => (
          <option key={item.code} value={item.code} className="bg-card text-card-foreground">
            {item.symbol} {item.code}
          </option>
        ))}
      </select>
    </label>
  );
}
