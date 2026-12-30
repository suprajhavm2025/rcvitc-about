"use client";

import { useState, type FormEvent } from "react";
import { EMAIL, INSTAGRAM, LINKEDIN } from "@/lib/site";
import { useInterest } from "./Interest";
import s from "./Footer.module.css";

type State = { kind: "idle" | "sending" | "sent" } | { kind: "error"; text: string };

export function Footer() {
  const { message, setMessage } = useInterest();
  const [state, setState] = useState<State>({ kind: "idle" });

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await res.json();
      if (!res.ok) return setState({ kind: "error", text: data.error });
      form.reset();
      setMessage("");
      setState({ kind: "sent" });
    } catch {
      setState({ kind: "error", text: `We couldn’t reach the server. Check your connection, or email ${EMAIL}.` });
    }
  };

  return (
    <footer id="contact" className={s.footer}>
      <div className={`wrap ${s.top}`}>
        <div>
          <h2>Show your interest</h2>
          <p className={s.lead}>Want to join, work with us or just ask something? Leave a message and we’ll write back.</p>
          <ul className={s.links}>
            <li><a href={`mailto:${EMAIL}`}><span>Email</span>{EMAIL}</a></li>
            <li><a href={INSTAGRAM} target="_blank" rel="noreferrer"><span>Instagram</span>@robotics_club_vitc</a></li>
            <li><a href={LINKEDIN} target="_blank" rel="noreferrer"><span>LinkedIn</span>Robotics Club, VIT Chennai</a></li>
          </ul>
        </div>
        <form className={s.form} onSubmit={send} aria-label="Send us a message">
          <label>Your name<input id="contact-name" name="name" autoComplete="name" maxLength={100} required /></label>
          <label>Your email<input name="email" type="email" autoComplete="email" maxLength={200} required /></label>
          <label className={s.wide}>
            Message
            <textarea name="message" rows={5} maxLength={1500} required value={message} onChange={(e) => setMessage(e.target.value)} />
          </label>
          <label className={s.trap} aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
          <div className={s.wide}>
            <button className="button" disabled={state.kind === "sending"}>
              {state.kind === "sending" ? "Sending" : "Send message"}
            </button>
            <p className={s.status} role="status">
              {state.kind === "sent" && "Message sent. We’ll write back."}
              {state.kind === "error" && state.text}
            </p>
          </div>
        </form>
      </div>
      <div className={s.bottom}>
        <div className="wrap">
          <a href="#main">About the club</a>
          <p>© 2026 Robotics Club, VIT Chennai</p>
        </div>
      </div>
    </footer>
  );
}
