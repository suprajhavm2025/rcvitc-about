"use client";

import { site } from "@/lib/site";
import type { Stats } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { Counter } from "./Counter";
import s from "./Numbers.module.css";

export function Numbers({ initial }: { initial: Stats }) {
  const { stats, highlights } = useApi("/api/stats", initial);
  return (
    <section className="section" aria-labelledby="numbers-title">
      <div className="wrap">
        <h2 id="numbers-title">What we’ve done so far</h2>
        <dl className={s.stats}>
          {stats.map((stat) => (
            <div key={stat.id}>
              <dt>{stat.label}</dt>
              <dd><Counter value={stat.value} suffix={stat.suffix} /></dd>
            </div>
          ))}
        </dl>
        <ul className={s.highlights}>
          {highlights.map((h) => {
            const inner = <><strong>{h.figure}</strong> <span>{h.text}</span></>;
            return <li key={h.id}>{h.href ? <a href={site(h.href)}>{inner}</a> : <p>{inner}</p>}</li>;
          })}
        </ul>
      </div>
    </section>
  );
}
