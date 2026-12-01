import { useEffect, useRef, useState } from "react";
import { fmt } from "@/lib/energy";
import { useSlide } from "./context";

/** Animated number that counts up on mount and glides smoothly on live updates; static in print/grid mode. */
export function CountUp({ to, digits = 0, duration = 1600, delay = 0 }: { to: number; digits?: number; duration?: number; delay?: number }) {
  const { static: isStatic } = useSlide();
  const [v, setV] = useState(isStatic ? to : 0);
  const currentRef = useRef(isStatic ? to : 0);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (isStatic) {
      currentRef.current = to;
      setV(to);
      return;
    }
    const isUpdate = mountedRef.current;
    mountedRef.current = true;
    const from = isUpdate ? currentRef.current : 0;
    if (from === to) {
      setV(to);
      return;
    }
    const activeDelay = isUpdate ? 0 : delay;
    const activeDuration = isUpdate ? Math.min(duration, 450) : duration;
    let raf = 0;
    const start = performance.now() + activeDelay;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / activeDuration));
      const next = from + (to - from) * (1 - Math.pow(1 - p, 3));
      currentRef.current = next;
      setV(next);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // Phones can pause animation frames (low-power mode, background iframes); always land on the final value.
    const done = setTimeout(() => {
      cancelAnimationFrame(raf);
      currentRef.current = to;
      setV(to);
    }, activeDelay + activeDuration + 150);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(done);
    };
  }, [to, duration, delay, isStatic]);
  return <>{fmt(v, digits)}</>;
}
