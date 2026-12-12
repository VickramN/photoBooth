import { describe, expect, it } from "vitest";
import { suggestTripDates, toIsoDate } from "./photoDates";

describe("toIsoDate", () => {
  it("uses the local calendar day, even late in the evening", () => {
    expect(toIsoDate(new Date(2026, 4, 3, 23, 30))).toBe("2026-05-03");
  });
  it("pads single-digit months and days", () => {
    expect(toIsoDate(new Date(2026, 0, 7))).toBe("2026-01-07");
  });
});

describe("suggestTripDates", () => {
  it("uses the earliest and latest capture days", () => {
    const dates = [
      new Date(2026, 4, 6),
      new Date(2026, 4, 3),
      new Date(2026, 4, 10),
    ];
    expect(suggestTripDates(dates)).toEqual({
      start: "2026-05-03",
      end: "2026-05-10",
    });
  });

  it("ignores photos without a date", () => {
    expect(suggestTripDates([null, new Date(2026, 4, 3), null])).toEqual({
      start: "2026-05-03",
      end: "2026-05-03",
    });
  });

  it("suggests nothing when no photo has a date", () => {
    expect(suggestTripDates([null, null])).toEqual({ start: null, end: null });
    expect(suggestTripDates([])).toEqual({ start: null, end: null });
  });

  it("ignores invalid dates", () => {
    expect(suggestTripDates([new Date("not a date")])).toEqual({
      start: null,
      end: null,
    });
  });
});
