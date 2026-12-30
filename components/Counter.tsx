"use client";

import { useEffect, useRef, useState } from "react";
import s from "./Counter.module.css";

/** Rolls each digit into place the first time it is seen. */
export function Counter({ value, suffix = "" }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  // Starts on the real number, so it is right without JavaScript.
  const [state, setState] = useState<"done" | "waiting" | "rolling">("done");

  useEffect(() => {
    const el = ref.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setState("waiting");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState("rolling");
        observer.disconnect();
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={ref} className={s.counter} data-state={state}>
      <span className="sr-only">{value}{suffix}</span>
      <span aria-hidden="true" className={s.digits}>
        {[...String(value)].map((digit, i) => (
          <span key={i} className={s.window}>
            <span className={s.reel} style={{ "--digit": state === "waiting" ? 0 : digit, "--i": i } as React.CSSProperties}>
              {[...Array(10).keys()].map((n) => <span key={n}>{n}</span>)}
            </span>
          </span>
        ))}
        {suffix}
      </span>
    </span>
  );
}
