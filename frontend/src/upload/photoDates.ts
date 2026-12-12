import { parse } from "exifr";

export interface TripDates {
  start: string | null;
  end: string | null;
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function suggestTripDates(dates: Array<Date | null>): TripDates {
  const days = dates
    .filter(
      (date): date is Date => date != null && !Number.isNaN(date.getTime()),
    )
    .map(toIsoDate)
    .sort();

  if (days.length === 0) {
    return { start: null, end: null };
  }
  return { start: days[0], end: days[days.length - 1] };
}
export async function readCapturedate(file: File): Promise<Date | null> {
  try {
    const exif = await parse(file, { pick: ["DateTimeOriginal"] });
    const taken: unknown = exif?.DateTimeOriginal;
    return taken instanceof Date ? taken : null;
  } catch {
    return null;
  }
}
