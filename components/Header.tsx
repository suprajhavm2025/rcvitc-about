"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";
import s from "./Header.module.css";

const LINKS = [
  { label: "Home", href: site("/") },
  { label: "Team", href: site("/team") },
  { label: "Events", href: site("/events") },
  { label: "Contact", href: "#contact" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header className={s.header} data-solid={scrolled || open}>
      <div className={`wrap ${s.bar}`}>
        <a className={s.brand} href={site("/")}>
          <Image src="https://rcvitc.in/logo.png" alt="" width={34} height={34} unoptimized priority />
          Robotics Club
        </a>
        <button
          className={s.toggle}
          type="button"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          <span /><span /><span />
        </button>
        <nav id="main-nav" aria-label="Main" className={s.nav} data-open={open}>
          <ul>
            {LINKS.map((link) => (
              <li key={link.label}><a href={link.href} onClick={() => setOpen(false)}>{link.label}</a></li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
