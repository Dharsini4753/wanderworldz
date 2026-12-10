import { describe, expect, it } from "vitest";
import {
  COMPANY_LOCATION,
  companyLocationQuery,
  companyMapsDirectionsUrl,
  companyMapsEmbedUrl,
  companyMapsSearchUrl,
} from "@/data/company-location";

describe("company location", () => {
  it("builds Google Maps links from the company name and address", () => {
    const query = companyLocationQuery();
    expect(query).toContain(COMPANY_LOCATION.name);
    expect(query).toContain("Kovilpatti, Tamil Nadu - 628501, India.");
    expect(query).not.toMatch(/-?\d{1,3}\.\d{3,}/);

    const search = new URL(companyMapsSearchUrl());
    expect(search.origin + search.pathname).toBe("https://www.google.com/maps/search/");
    expect(search.searchParams.get("query")).toBe(query);
    expect(search.searchParams.has("origin")).toBe(false);

    const directions = new URL(companyMapsDirectionsUrl());
    expect(directions.origin + directions.pathname).toBe("https://www.google.com/maps/dir/");
    expect(directions.searchParams.get("destination")).toBe(query);
    expect(directions.searchParams.has("origin")).toBe(false);

    const embed = new URL(companyMapsEmbedUrl());
    expect(embed.searchParams.get("q")).toBe(query);
    expect(embed.searchParams.get("output")).toBe("embed");
    expect(embed.searchParams.has("ll")).toBe(false);
  });
});
