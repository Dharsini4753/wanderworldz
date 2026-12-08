import { describe, expect, it } from "vitest";
import { canReviewTrip } from "@/lib/trips";

describe("post-trip feedback", () => {
  it("allows feedback for visited trips", () => {
    expect(canReviewTrip("visited")).toBe(true);
  });

  it("does not allow post-trip feedback for upcoming trips", () => {
    expect(canReviewTrip("upcoming")).toBe(false);
  });
});
