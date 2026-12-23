export interface CalendarDay {
  // `2026-12-24`.
  readonly key: string;
  readonly day: number;
  // In the month shown, rather than one of the days that fill its first and last week.
  readonly inside: boolean;
}

const DAY = 86_400_000;

// Calendar days as `2026-12-24`, counted in UTC throughout, so no time zone moves one.
export class CalendarMonth {
  private constructor() {}

  public static isDay(value: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
  }

  // The reader's today, not the server's.
  public static today(): string {
    const now = new Date();
    return CalendarMonth.keyOf(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }

  public static plusDays(key: string, days: number): string {
    return CalendarMonth.keyOf(Date.parse(key) + days * DAY);
  }

  // The same day of another month, or its last one: 31 January and a month is 28 February.
  public static plusMonths(key: string, months: number): string {
    const date = new Date(Date.parse(key));
    const month = date.getUTCMonth() + months;
    const last = new Date(Date.UTC(date.getUTCFullYear(), month + 1, 0)).getUTCDate();
    return CalendarMonth.keyOf(
      Date.UTC(date.getUTCFullYear(), month, Math.min(date.getUTCDate(), last)),
    );
  }

  // Always six weeks, so the calendar never changes height. `firstDay` is 1 for Monday, 7 for
  // Sunday, as `Intl.Locale` counts.
  public static weeks(key: string, firstDay: number): readonly (readonly CalendarDay[])[] {
    const month = key.slice(0, 7);
    const first = Date.parse(`${month}-01`);
    const before = (new Date(first).getUTCDay() - (firstDay % 7) + 7) % 7;
    return Array.from({ length: 6 }, (_, week) =>
      Array.from({ length: 7 }, (_, at) => {
        const day = CalendarMonth.keyOf(first + (week * 7 + at - before) * DAY);
        return { key: day, day: Number(day.slice(8)), inside: day.startsWith(month) };
      }),
    );
  }

  public static firstDayOf(locale: string): number {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    return info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay ?? 1;
  }

  public static format(key: string, locale: string, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(Date.parse(key));
  }

  private static keyOf(time: number): string {
    return new Date(time).toISOString().slice(0, 10);
  }
}
