"use client";

import { useRef, useState } from "react";
import type { Department } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useInterest } from "./Interest";
import { LedMatrix } from "./LedMatrix";
import s from "./Departments.module.css";

function Card({ dept }: { dept: Department }) {
  const [flipped, setFlipped] = useState(false);
  const front = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const { setDepartment } = useInterest();

  const flip = (to: boolean) => {
    setFlipped(to);
    // Focus follows the visible side once React has made it reachable.
    requestAnimationFrame(() => (to ? back : front).current?.focus({ preventScroll: true }));
  };

  return (
    <li className={s.card} data-flipped={flipped} onKeyDown={(e) => e.key === "Escape" && flipped && flip(false)}>
      <div className={s.inner}>
        <button ref={front} type="button" className={s.front} inert={flipped} onClick={() => flip(true)}>
          <LedMatrix rows={dept.matrix} />
          <span className={s.name}>{dept.name}</span>
          <span>{dept.summary}</span>
          <span className={s.hint}>What you’d do</span>
        </button>
        <div className={s.back} inert={!flipped}>
          <button ref={back} type="button" className={s.close} onClick={() => flip(false)}>
            <span className={s.name}>{dept.name}</span>
            <span className={s.hint}>Back<span className="sr-only"> to the front of the card</span></span>
          </button>
          <ul>{dept.tasks.map((task) => <li key={task}>{task}</li>)}</ul>
          <a className="link" href="#join" onClick={() => setDepartment(dept.id)}>
            Join {dept.name}
          </a>
        </div>
      </div>
    </li>
  );
}

export function Departments({ initial }: { initial: Department[] }) {
  const departments = useApi("/api/departments", initial);
  return (
    <section id="departments" className="section" aria-labelledby="departments-title">
      <div className="wrap">
        <h2 id="departments-title">Departments</h2>
        <p className={`lead ${s.lead}`}>Not everyone here solders. Tap a card to see what each department does.</p>
        <ul className={s.grid}>{departments.map((dept) => <Card key={dept.id} dept={dept} />)}</ul>
      </div>
    </section>
  );
}
