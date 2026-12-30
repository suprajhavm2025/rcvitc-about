export type Milestone = {
  id: string;
  /** Short label on the dock, e.g. "2025". */
  year: string;
  date: string;
  title: string;
  body: string;
  /** Path on rcvitc.in, e.g. "/events/havoq". */
  href?: string;
  image?: { src: string; alt: string; width: number; height: number };
};

export type Department = {
  id: string;
  name: string;
  summary: string;
  tasks: string[];
  /** Eight rows of eight characters, "#" for a lit LED. */
  matrix: string[];
};

export type BuildStep = { id: string; title: string; body: string };

export type Stat = { id: string; label: string; value: number; suffix?: string };
export type Highlight = { id: string; figure: string; text: string; href?: string };
export type Stats = { stats: Stat[]; highlights: Highlight[] };
