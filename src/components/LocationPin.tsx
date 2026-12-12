import { companyMapsSearchUrl, COMPANY_LOCATION } from "@/data/company-location";
import { cn } from "@/lib/utils";

export function LocationPinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 36" aria-hidden="true" className={className}>
      <path
        fill="#e11d48"
        d="M12 0C5.37 0 0 5.28 0 11.79 0 20.55 12 36 12 36s12-15.45 12-24.21C24 5.28 18.63 0 12 0z"
      />
      <circle cx="12" cy="12" r="4.4" fill="#fff" />
      <circle cx="12" cy="12" r="2.1" fill="#be123c" />
    </svg>
  );
}

export function LocationPinLink({
  className,
  iconClassName,
  label = `Open ${COMPANY_LOCATION.name} in Google Maps`,
}: {
  className?: string;
  iconClassName?: string;
  label?: string;
}) {
  return (
    <a
      href={companyMapsSearchUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={`${COMPANY_LOCATION.name}. ${COMPANY_LOCATION.address}`}
      className={cn(
        "location-pin-link inline-flex shrink-0 items-center justify-center rounded-2xl bg-rose-500/10 transition duration-300 hover:bg-rose-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 active:scale-95",
        className,
      )}
    >
      <LocationPinIcon className={cn("location-pin h-7 w-7", iconClassName)} />
    </a>
  );
}
