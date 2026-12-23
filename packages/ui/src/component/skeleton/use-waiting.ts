import { useEffect, useRef, useState } from "../../import.js";

const LATER = 400;
const HOLD = 300;

// Turns "is it loading" into "is a skeleton up". Draw the skeleton whenever this is true, with
// the class `ui-late`: its room is taken at once, and it shows itself only if the wait goes on.
// One that did show stays long enough to be seen, because one that blinks is worse than none.
export function useWaiting(pending: boolean): boolean {
  const [held, setHeld] = useState(false);
  const since = useRef(0);
  const [was, setWas] = useState(pending);

  // During render, so there is no frame between the skeleton and what follows it.
  if (was !== pending) {
    setWas(pending);
    if (!pending) setHeld(true);
  }

  useEffect(() => {
    if (pending) {
      since.current = performance.now();
      setHeld(false);
      return;
    }
    if (!held) return;
    const seen = performance.now() - since.current - LATER;
    if (seen <= 0 || seen >= HOLD) {
      setHeld(false);
      return;
    }
    const timer = setTimeout(() => setHeld(false), HOLD - seen);
    return () => clearTimeout(timer);
  }, [pending, held]);

  return pending || held;
}
