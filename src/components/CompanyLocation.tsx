import { Navigation } from "lucide-react";
import {
  COMPANY_LOCATION,
  companyMapsDirectionsUrl,
  companyMapsEmbedUrl,
} from "@/data/company-location";
import { LocationPinLink } from "@/components/LocationPin";

export function CompanyLocation() {
  return (
    <section aria-labelledby="company-location-heading" className="mt-8">
      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <article className="flex flex-col rounded-3xl bg-card p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant sm:p-7">
          <div className="flex items-start gap-4">
            <LocationPinLink className="h-14 w-14" iconClassName="h-9 w-9" />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-rose-600">Company location</p>
              <h2 id="company-location-heading" className="mt-1 font-display text-2xl leading-tight sm:text-3xl">
                {COMPANY_LOCATION.name}
              </h2>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-foreground">{COMPANY_LOCATION.address}</p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Temporary demo office for testing. The pin and Get Directions open Google Maps in a new tab using this address.
          </p>

          <a
            href={companyMapsDirectionsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-card transition duration-300 hover:scale-[1.01] hover:bg-rose-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            <Navigation className="h-4 w-4" />
            Get Directions
          </a>
        </article>

        <div className="overflow-hidden rounded-3xl bg-card shadow-card">
          <div className="relative aspect-[4/3] min-h-64 w-full sm:aspect-[16/10] sm:min-h-72 lg:aspect-auto lg:h-full lg:min-h-[22rem]">
            <iframe
              title={`Map showing ${COMPANY_LOCATION.name}`}
              src={companyMapsEmbedUrl()}
              className="absolute inset-0 h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}
