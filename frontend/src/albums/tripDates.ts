function parseLocalDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatTripDates(
  start: string | null,
  end: string | null,
  locale?: string,
): string | null {
  const single = start ?? end;
  if (single === null) {
    return null;
  }

  const format = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  if (start && end && start !== end) {
    return format.formatRange(parseLocalDate(start), parseLocalDate(end));
  }
  return format.format(parseLocalDate(single));
}
