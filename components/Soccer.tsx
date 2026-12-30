"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { site } from "@/lib/site";
import { createMatch, GOALS_TO_WIN, stepMatch, type Match } from "@/lib/soccer";
import type { SoccerScene } from "@/lib/soccer-scene";
import s from "./Soccer.module.css";

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};
const BEST = "rcvitc-soccer-best";
const STICK = 44; // px the thumb can move from the centre

const readBest = () => {
  try { return Number(localStorage.getItem(BEST)) || 0; } catch { return 0; }
};
const saveBest = (time: number) => {
  try { localStorage.setItem(BEST, String(time)); } catch { /* private browsing */ }
};

export function Soccer() {
  const arena = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const scene = useRef<SoccerScene | null>(null);
  const match = useRef<Match>(createMatch());
  const keys = useRef(new Set<string>());
  const stick = useRef({ x: 0, y: 0 });
  const kick = useRef(false);
  const start = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<"ready" | "playing" | "won">("ready");
  const [goals, setGoals] = useState(0);
  const [best, setBest] = useState(0);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);

  // Load the field when it is close, and draw it once so there is something to look at.
  useEffect(() => {
    const view = canvas.current!;
    setBest(readBest());
    let gone = false;
    let loading = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return setMode((now) => (now === "playing" ? "ready" : now));
      if (loading) return;
      loading = true;
      import("@/lib/soccer-scene")
        .then(({ createSoccerScene }) => {
          if (gone) return;
          scene.current = createSoccerScene(view);
          if (process.env.NODE_ENV !== "production") Object.assign(view, { match });
          scene.current.render(match.current, 0);
        })
        .catch(() => !gone && setFailed(true));
    }, { rootMargin: "300px 0px" });
    observer.observe(view);
    const size = new ResizeObserver(() => {
      scene.current?.resize();
      scene.current?.render(match.current, 0);
    });
    size.observe(view);
    return () => {
      gone = true;
      observer.disconnect();
      size.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    if (mode !== "playing") return;
    const m = match.current;
    let last = 0;
    let frame = 0;
    let finish = 0;

    const loop = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
      last = now;
      let { x, y } = stick.current;
      keys.current.forEach((code) => {
        x += KEYS[code][0];
        y += KEYS[code][1];
      });
      const size = Math.max(1, Math.hypot(x, y));
      // On tall screens the goal is at the top, so up on the stick means towards the goal.
      const input = scene.current?.portrait() ? { x: -y / size, z: x / size } : { x: x / size, z: y / size };
      stepMatch(m, { ...input, kick: kick.current }, dt);
      kick.current = false;
      scene.current?.render(m, dt);
      setGoals(m.goals);
      if (clock.current) clock.current.textContent = m.time.toFixed(1);
      if (m.goals === GOALS_TO_WIN && (finish += dt) > 1.3) {
        const before = readBest();
        if (!before || m.time < before) {
          saveBest(m.time);
          setBest(m.time);
        }
        setTime(m.time);
        return setMode("won");
      }
      frame = requestAnimationFrame(loop);
    };

    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "Escape") return setMode("ready");
      if (e.code === "Space") {
        if (!e.repeat) kick.current = true;
      } else if (KEYS[e.code]) keys.current.add(e.code);
      else return;
      e.preventDefault(); // stop the page scrolling while you play
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const release = () => {
      keys.current.clear();
      stick.current = { x: 0, y: 0 };
    };
    frame = requestAnimationFrame(loop);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      cancelAnimationFrame(frame);
      release();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, [mode]);

  useEffect(() => {
    if (mode === "won") start.current?.focus({ preventScroll: true });
    if (mode === "playing") {
      // Runs after the thumb controls have appeared, so the whole game is centred.
      arena.current?.focus({ preventScroll: true });
      arena.current?.scrollIntoView({ block: "center" });
    }
  }, [mode]);

  const play = () => {
    match.current = createMatch();
    setGoals(0);
    setMode("playing");
  };

  const push = useCallback((e: PointerEvent<HTMLDivElement>) => {
    const pad = e.currentTarget;
    if (e.type === "pointerdown") pad.setPointerCapture(e.pointerId);
    else if (e.type !== "pointermove" || !pad.hasPointerCapture(e.pointerId)) {
      if (e.type !== "pointermove") {
        stick.current = { x: 0, y: 0 };
        knob.current!.style.transform = "";
      }
      return;
    }
    const box = pad.getBoundingClientRect();
    const dx = e.clientX - box.left - box.width / 2;
    const dy = e.clientY - box.top - box.height / 2;
    const far = Math.max(1, Math.hypot(dx, dy) / STICK);
    stick.current = { x: dx / far / STICK, y: dy / far / STICK };
    knob.current!.style.transform = `translate(${dx / far}px, ${dy / far}px)`;
  }, []);

  return (
    <section id="play" className="section" aria-labelledby="play-title">
      <div className="wrap">
        <h2 id="play-title">Your turn to drive</h2>
        <p className={`lead ${s.lead}`}>
          We run robo soccer at TechnoVIT, and this is a small version of it. Get {GOALS_TO_WIN} goals past the keeper
          as fast as you can. <a className="link" href={site("/events/robo-soccer")}>See the real event</a>
        </p>

        {!failed && (
          <div ref={arena} className={s.arena} data-mode={mode} tabIndex={-1} role="group" aria-label="Robo soccer game">
            <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
            <div className={s.score}>
              <span className={s.goals}>
                <span className="sr-only" role="status">{goals} of {GOALS_TO_WIN} goals</span>
                {Array.from({ length: GOALS_TO_WIN }, (_, i) => <i key={i} data-on={i < goals} />)}
              </span>
              <span className={s.clock} aria-hidden="true"><span ref={clock}>0.0</span> s</span>
              {mode === "playing" && <button type="button" onClick={() => setMode("ready")}>Quit</button>}
            </div>

            {mode !== "playing" && (
              <div className={s.panel}>
                <h3>{mode === "won" ? `You won in ${time.toFixed(1)} seconds` : "Robo soccer"}</h3>
                {mode === "ready" && (
                  <>
                    <p className={s.withKeys}>Arrow keys to drive, space to kick. Drive into the ball to pick it up.</p>
                    <p className={s.withTouch}>Left thumb to drive, right thumb to kick. Drive into the ball to pick it up.</p>
                  </>
                )}
                {best > 0 && <p>{mode === "won" && best === time ? "That’s your best time." : `Your best is ${best.toFixed(1)} seconds.`}</p>}
                <button ref={start} type="button" className="button" onClick={play}>
                  {mode === "won" ? "Play again" : "Play"}
                </button>
              </div>
            )}

            {mode === "playing" && (
              <div className={s.pads}>
                <div className={s.stick} onPointerDown={push} onPointerMove={push} onPointerUp={push} onPointerCancel={push}>
                  <span ref={knob} />
                </div>
                <button type="button" className={s.kick} onPointerDown={() => (kick.current = true)}>Kick</button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
