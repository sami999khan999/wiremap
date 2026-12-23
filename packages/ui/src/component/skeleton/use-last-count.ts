import { useEffect, useState } from "../../import.js";

// How many rows a list had last time, so its skeleton takes the room the list will.
export function useLastCount(key: string, count: number | undefined, fallback: number): number {
  const [last, setLast] = useState(fallback);

  // After mount: the server has no storage, and the first render must match its own.
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(`wiremap.rows.${key}`));
      if (saved > 0) setLast(saved);
    } catch {
      // The fallback stands.
    }
  }, [key]);
  useEffect(() => {
    if (count === undefined || count === 0) return;
    try {
      localStorage.setItem(`wiremap.rows.${key}`, String(Math.min(count, 12)));
    } catch {
      // Not kept; the next skeleton uses the fallback.
    }
  }, [key, count]);
  return last;
}
