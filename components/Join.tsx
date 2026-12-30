"use client";

import { site } from "@/lib/site";
import type { Department } from "@/lib/types";
import { useState } from "react";
import { useInterest } from "./Interest";
import s from "./Join.module.css";

const EXPERIENCE = [
  { id: "new", label: "I’m new to robotics", line: "I’m new to robotics and want to start with the beginner workshops." },
  { id: "some", label: "I’ve built a few things", line: "I’ve built a few things already and want to work on bigger projects." },
];

export function Join({ departments }: { departments: Department[] }) {
  const { department, setDepartment, message, setMessage } = useInterest();
  const [experience, setExperience] = useState(EXPERIENCE[0].id);
  const [draft, setDraft] = useState("");

  const chosen = departments.find((d) => d.id === department);
  const preview = [
    "Hi, I’d like to join Robotics Club.",
    EXPERIENCE.find((e) => e.id === experience)!.line,
    chosen ? `I’m interested in ${chosen.name}.` : "I’m not sure which department suits me yet.",
  ].join(" ");

  const applyMessage = () => {
    // Replace our own earlier draft, but never something the visitor typed.
    setMessage(!message.trim() || message === draft ? preview : `${message.trimEnd()}\n\n${preview}`);
    setDraft(preview);
    document.getElementById("contact")?.scrollIntoView();
    document.getElementById("contact-name")?.focus({ preventScroll: true });
  };

  return (
    <section id="join" className="section" aria-labelledby="join-title">
      <div className={`wrap ${s.join}`}>
        <div>
          <h2 id="join-title">How to join</h2>
          <ol className={s.steps}>
            <li>
              <h3>Come to a workshop</h3>
              <p>New members start with RevUp, our beginner Arduino series. You don’t need any experience.</p>
              <a className="link" href={site("/events")}>See events</a>
            </li>
            <li>
              <h3>Pick a department</h3>
              <p>Choose the one that sounds like you. If you can’t decide, ask us.</p>
              <a className="link" href="#departments">Compare departments</a>
            </li>
            <li>
              <h3>Send us a message</h3>
              <p>Tell us what you’d like to do and we’ll write back.</p>
            </li>
          </ol>
        </div>

        <div className={s.picker}>
          <h3>Write your message</h3>
          <fieldset>
            <legend>Where are you starting from?</legend>
            <div className={s.chips}>
              {EXPERIENCE.map((e) => (
                <label key={e.id}>
                  <input type="radio" name="experience" checked={experience === e.id} onChange={() => setExperience(e.id)} />
                  <span>{e.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Which department?</legend>
            <div className={s.chips}>
              {[...departments, { id: "", name: "Not sure yet" }].map((d) => (
                <label key={d.id}>
                  <input type="radio" name="department" checked={department === d.id} onChange={() => setDepartment(d.id)} />
                  <span>{d.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className={s.preview} aria-live="polite">{preview}</p>
          <button className="button" type="button" onClick={applyMessage}>Use this message</button>
        </div>
      </div>
    </section>
  );
}
