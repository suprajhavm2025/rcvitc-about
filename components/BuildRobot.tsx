"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { RobotScene } from "@/lib/robot-scene";
import type { BuildStep } from "@/lib/types";
import s from "./BuildRobot.module.css";

const BUILD_END = 0.88; // keep in step with lib/robot-scene.ts

export function BuildRobot({ steps }: { steps: BuildStep[] }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const robot = useRef<RobotScene | null>(null);
  const press = useRef<{ x: number; moved: number } | null>(null);
  const [active, setActive] = useState(0);
  const [handover, setHandover] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = section.current!;
    const view = canvas.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = 0;
    let gone = false;
    let near = false;
    let loading = false;

    const read = () => {
      const box = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -box.top / (box.height - window.innerHeight)));
      robot.current?.setProgress(p);
      setActive(Math.min(steps.length - 1, Math.floor((p / BUILD_END) * steps.length)));
      setHandover(p > BUILD_END + 0.02);
    };
    const loop = (now: number) => {
      robot.current?.frame(last ? (now - last) / 1000 : 1 / 60);
      last = now;
      frame = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (near && robot.current) frame = requestAnimationFrame(loop);
    };

    // The 3D code is only downloaded when the visitor gets close, and only runs while it can be seen.
    const observer = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        if (near && !robot.current && !loading) {
          loading = true;
          import("@/lib/robot-scene")
            .then(({ createRobotScene }) => {
              if (gone) return;
              robot.current = createRobotScene(view);
              if (process.env.NODE_ENV !== "production") Object.assign(view, { robot: robot.current });
              read();
              robot.current.settle();
              play();
            })
            .catch(() => !gone && setFailed(true));
        }
        play();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(el);

    const onPointer = (e: globalThis.PointerEvent) =>
      robot.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
    const size = new ResizeObserver(() => {
      robot.current?.resize();
      read();
    });
    size.observe(view);
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      size.disconnect();
      window.removeEventListener("scroll", read);
      window.removeEventListener("pointermove", onPointer);
      robot.current?.dispose();
      robot.current = null;
    };
  }, [steps.length]);

  const down = (e: PointerEvent) => {
    press.current = { x: e.clientX, moved: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!press.current) return;
    const dx = e.clientX - press.current.x;
    press.current.x = e.clientX;
    press.current.moved += Math.abs(dx);
    robot.current?.drag(dx);
  };
  const lift = () => {
    if (press.current && press.current.moved < 6) robot.current?.pop();
    press.current = null;
  };

  return (
    <section ref={section} id="build" className={s.section} data-static={failed} aria-labelledby="build-title">
      <div className={s.screen}>
        <canvas
          ref={canvas}
          className={s.canvas}
          aria-hidden="true"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={lift}
          onPointerCancel={() => (press.current = null)}
        />
        <div className={`wrap ${s.copy}`} data-handover={handover}>
          <h2 id="build-title">Build a robot with us</h2>
          <ol className={s.steps}>
            {steps.map((step, i) => (
              <li key={step.id} data-state={i === active ? "now" : i < active ? "past" : "next"}>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
          <div className={s.foot}>
            <div className={s.bars} aria-hidden="true">
              {steps.map((step, i) => <span key={step.id} data-on={i <= active} />)}
            </div>
            <p className={s.hint} aria-hidden="true">Drag to spin it. Tap to shake it up.</p>
            <a className="link" href="#story">Skip to our story</a>
          </div>
        </div>
      </div>
    </section>
  );
}
