"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRobot, gainFromSlider, stepRobot, type Robot } from "@/lib/follower";
import { site } from "@/lib/site";
import { buildTrack, type Point, type Track } from "@/lib/track";
import type { Milestone } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { LineBot } from "./LineBot";
import s from "./Timeline.module.css";

const WIDE = "(min-width: 1050px)"; // matches the two-column breakpoint in the CSS
const AUTODRIVE_SPEED = 300; // px per second

type Layout = { track: Track; stops: Point[]; scale: number; width: number; height: number };

export function Timeline({ initial }: { initial: Milestone[] }) {
  const milestones = useApi("/api/timeline", initial);
  const stage = useRef<HTMLDivElement>(null);
  const bot = useRef<HTMLButtonElement>(null);
  const lit = useRef<SVGRectElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const robot = useRef<Robot | null>(null);
  const gain = useRef(gainFromSlider(50));
  const [layout, setLayout] = useState<Layout | null>(null);
  const [reached, setReached] = useState(0);
  const [driving, setDriving] = useState(false);
  const [spins, setSpins] = useState(0);

  // Lay the line through the stops, wherever the cards ended up.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      const wide = window.matchMedia(WIDE).matches;
      const centre = wide ? width / 2 : 28;
      const amplitude = wide ? 62 : 11;
      const stops = [...el.querySelectorAll<HTMLElement>("[data-stop]")].map((stop, i) => ({
        x: centre + amplitude * (i % 2 ? 1 : -1),
        y: stop.offsetTop + 34,
      }));
      if (stops.length < 2) return;
      const track = buildTrack(stops, centre, amplitude, wide ? 340 : 150);
      robot.current = null;
      setLayout({ track, stops, scale: wide ? 1 : 0.58, width, height: el.clientHeight });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [milestones]);

  // Drive. The loop runs only while the robot has somewhere to go.
  useEffect(() => {
    const el = stage.current;
    const body = bot.current;
    if (!el || !body || !layout) return;
    const { track, stops, scale } = layout;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const leds = [...body.querySelectorAll<SVGElement>("[data-led]")];
    const r = (robot.current ??= createRobot(track));
    let frame = 0;
    let running = false;
    let last = 0;
    let angle = 180;
    let rolled = 0;

    const targetY = () => {
      const y = window.innerHeight * 0.55 - el.getBoundingClientRect().top;
      return Math.min(track.bottom, Math.max(track.top, y));
    };

    const draw = () => {
      body.style.transform = `translate(${r.x}px, ${r.y}px) scale(${scale}) rotate(${angle}deg)`;
      body.style.setProperty("--roll", String(rolled % 6));
      lit.current?.setAttribute("height", String(r.y));
      const off = r.error / scale;
      // The LEDs sit in the robot's own frame, so they mirror when it faces down the page.
      leds.forEach((led, i) => (led.dataset.on = String(Math.abs((i - 2) * 7.5 + off * r.dir) < 5)));
      const say =
        r.speed === 0 ? (r.y >= track.bottom - 1 ? "Finished" : "Parked")
        : Math.abs(off) > 17 ? "Lost the line"
        : Math.abs(off) > 6 ? "Correcting"
        : "On the line";
      if (status.current && status.current.textContent !== say) status.current.textContent = say;
      setReached(stops.filter((stop) => stop.y <= r.y + 12).length);
    };

    const tick = (now: number) => {
      const dt = last ? (now - last) / 1000 : 1 / 60;
      let settled = true;
      last = now;
      const from = r.y;
      if (calm.matches) {
        r.y = targetY();
        r.x = track.xAt(r.y);
        r.error = 0;
        angle = 180;
      } else {
        stepRobot(r, track, targetY(), gain.current, scale, dt);
        rolled += Math.abs(r.y - from) / scale;
        const facing = r.dir === 1 ? 180 - (r.heading * 180) / Math.PI : (r.heading * 180) / Math.PI;
        angle += (facing - angle) * Math.min(1, dt * 22);
        settled = r.speed === 0 && Math.abs(facing - angle) < 0.5;
      }
      draw();
      running = !settled;
      if (running) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (running) return;
      running = true;
      last = 0;
      frame = requestAnimationFrame(tick);
    };

    r.y = targetY();
    r.x = track.xAt(r.y);
    draw();
    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, [layout]);

  // Autodrive scrolls the page through the story until it ends or the visitor takes over.
  useEffect(() => {
    if (!driving || !layout) return;
    const el = stage.current!;
    const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.55;
    const end = top + layout.track.bottom;
    let y = window.scrollY >= end - 40 || window.scrollY < top ? top : window.scrollY;
    let last = performance.now();
    let frame = requestAnimationFrame(function roll(now) {
      y += (AUTODRIVE_SPEED * Math.min(now - last, 50)) / 1000;
      last = now;
      window.scrollTo({ top: y, behavior: "instant" });
      if (y >= end) setDriving(false);
      else frame = requestAnimationFrame(roll);
    });
    const stop = (e: Event) => {
      const onDock = e.target instanceof Element && e.target.closest("[data-dock]");
      if (e.type === "wheel" || !onDock) setDriving(false);
    };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    events.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((name) => window.removeEventListener(name, stop));
    };
  }, [driving, layout]);

  const setGain = useCallback((value: number) => (gain.current = gainFromSlider(value)), []);
  const current = milestones[Math.max(0, reached - 1)];

  return (
    <section id="story" className={`section ${s.section}`} aria-labelledby="story-title">
      <div className="wrap">
        <div className={s.intro}>
          <h2 id="story-title">Our story</h2>
          <p className="lead">
            Scroll and the robot drives you through it. It steers from a sensor bar, the way our line followers do.
            Turn its gain down and it cuts the corners. Turn it up and it starts to twitch.
          </p>
        </div>

        <div className={s.stage} ref={stage}>
          {layout && (
            <svg className={s.track} width={layout.width} height={layout.height} aria-hidden="true">
              <clipPath id="driven"><rect ref={lit} width={layout.width} height="0" /></clipPath>
              <path className={s.line} d={layout.track.d} />
              <path className={s.driven} d={layout.track.d} clipPath="url(#driven)" />
              {layout.stops.map((stop, i) => (
                <g key={milestones[i]?.id ?? i} transform={`translate(${stop.x} ${stop.y})`} data-reached={i < reached}>
                  <circle className={s.ping} r="10" />
                  <circle className={s.node} r={layout.scale === 1 ? 9 : 6} />
                </g>
              ))}
            </svg>
          )}
          <button
            ref={bot}
            className={s.bot}
            type="button"
            aria-label="Spin the robot"
            hidden={!layout}
            onClick={() => setSpins(spins + 1)}
          >
            <span style={{ rotate: `${spins * 360}deg` }}><LineBot /></span>
          </button>
          <ol className={s.stops}>
            {milestones.map((m, i) => (
              <li key={m.id} data-stop="" data-reached={i < reached} className={s.stop}>
                <article>
                  <p className={s.date}>{m.date}</p>
                  <h3>{m.title}</h3>
                  <p>{m.body}</p>
                  {m.image && (
                    <Image
                      className="photo"
                      src={m.image.src}
                      alt={m.image.alt}
                      width={m.image.width}
                      height={m.image.height}
                      sizes="(min-width: 900px) 420px, 80vw"
                    />
                  )}
                  {m.href && (
                    <a className="link" href={site(m.href)}>
                      See the event<span className="sr-only">: {m.title}</span>
                    </a>
                  )}
                </article>
              </li>
            ))}
          </ol>
        </div>

        <div className={s.dock} data-dock="">
          <p className={s.readout} aria-hidden="true">
            <strong>{current?.year}</strong>
            <span ref={status}>Parked</span>
          </p>
          <label className={s.gain}>
            <span>Gain</span>
            <input type="range" min="0" max="100" defaultValue="50" onChange={(e) => setGain(Number(e.target.value))} />
          </label>
          <button className={s.drive} type="button" aria-pressed={driving} onClick={() => setDriving(!driving)}>
            {driving ? "Stop" : "Drive"}
          </button>
        </div>
      </div>
    </section>
  );
}
