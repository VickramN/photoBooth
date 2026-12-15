import { describe, expect, it } from "vitest";
import { formatTripDates } from "./tripDates";

describe("formatTripDates", () => {
  it("returns null when there are no dates", () => {
    expect(formatTripDates(null, null, "en-US")).toBeNull();
  });

  it("formats a single start date", () => {
    expect(formatTripDates("2026-03-14", null, "en-US")).toBe("Mar 14, 2026");
  });

  it("formats a single date when start and end are the same day", () => {
    expect(formatTripDates("2026-03-14", "2026-03-14", "en-US")).toBe(
      "Mar 14, 2026",
    );
  });

  it("keeps the first day of a month on the right day", () => {
    expect(formatTripDates("2026-03-01", null, "en-US")).toBe("Mar 1, 2026");
  });

  it("formats a range across months", () => {
    const result = formatTripDates("2026-03-28", "2026-04-03", "en-US");
    expect(result).toContain("Mar 28");
    expect(result).toContain("Apr 3");
    expect(result).toContain("2026");
  });
});
