import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  DESTINATION_IMAGE_PLACEHOLDER,
  handleDestinationImageError,
} from "@/lib/destination-image";

describe("destination image fallback", () => {
  it("uses the app-base placeholder for a failed image without looping if it also errors", () => {
    render(
      <img
        src="/missing-destination-image.jpg"
        alt="Failed destination"
        onError={handleDestinationImageError}
      />,
    );
    const image = screen.getByAltText("Failed destination") as HTMLImageElement;
    const expectedUrl = new URL(DESTINATION_IMAGE_PLACEHOLDER, image.baseURI).href;

    fireEvent.error(image);
    expect(image.src).toBe(expectedUrl);

    fireEvent.error(image);
    expect(image.src).toBe(expectedUrl);
  });
});
