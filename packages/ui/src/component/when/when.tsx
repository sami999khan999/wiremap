import { DateFormat } from "../../format/index.js";
import { useEffect, useState } from "../../import.js";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface WhenProps {
  readonly date: Date;
  readonly className?: string;
}

// A moment as a reader thinks of it: "5 minutes ago", "yesterday", then the day itself. The
// hint has the exact time, in the reader's own zone and language.
export function When({ date, className }: WhenProps) {
  // Null on the server and until the page is awake: neither knows the reader's zone.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), MINUTE * 1000);
    return () => clearInterval(timer);
  }, []);

  if (now === null) {
    return (
      <time dateTime={date.toISOString()} className={className}>
        {DateFormat.day(date)}
      </time>
    );
  }
  const language = document.documentElement.lang || undefined;
  return (
    <time
      dateTime={date.toISOString()}
      className={className}
      data-hint={date.toLocaleString(language, { dateStyle: "full", timeStyle: "short" })}
    >
      {When.words(date, now, language)}
    </time>
  );
}

When.words = (date: Date, now: number, language?: string): string => {
  const seconds = Math.round((date.getTime() - now) / 1000);
  const away = Math.abs(seconds);
  const relative = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
  if (away < MINUTE) return relative.format(0, "second");
  if (away < HOUR) return relative.format(Math.trunc(seconds / MINUTE), "minute");
  if (away < DAY) return relative.format(Math.trunc(seconds / HOUR), "hour");
  if (away < 7 * DAY) return relative.format(Math.trunc(seconds / DAY), "day");
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString(language, {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
};
