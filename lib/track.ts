export type Point = { x: number; y: number };
export type Track = { d: string; xAt: (y: number) => number; top: number; bottom: number };

const SAMPLES = 24;

/**
 * Builds a smooth line through points that go steadily down the page.
 * Long gaps get extra bends, so the line keeps weaving on tall phone layouts.
 */
export function buildTrack(stops: Point[], centre: number, amplitude: number, bendEvery: number): Track {
  const points: Point[] = [stops[0]];
  for (let i = 1; i < stops.length; i++) {
    const from = stops[i - 1];
    const to = stops[i];
    let bends = Math.max(1, Math.round((to.y - from.y) / bendEvery));
    if (bends % 2 === 0) bends -= 1;
    const side = Math.sign(from.x - centre) || -1;
    for (let b = 1; b < bends; b++) {
      points.push({
        x: centre + amplitude * side * (b % 2 ? -1 : 1),
        y: from.y + ((to.y - from.y) * b) / bends,
      });
    }
    points.push(to);
  }

  let d = `M${points[0].x} ${points[0].y}`;
  const table: Point[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const mid = (a.y + b.y) / 2;
    d += `C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`;
    for (let s = 1; s <= SAMPLES; s++) {
      const t = s / SAMPLES;
      table.push({
        x: a.x + (b.x - a.x) * (3 * t * t - 2 * t * t * t),
        y: a.y + (b.y - a.y) * (1.5 * t - 1.5 * t * t + t * t * t),
      });
    }
  }

  const top = table[0].y;
  const bottom = table[table.length - 1].y;
  const xAt = (y: number) => {
    if (y <= top) return table[0].x;
    if (y >= bottom) return table[table.length - 1].x;
    let lo = 0;
    let hi = table.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (table[m].y <= y) lo = m;
      else hi = m;
    }
    const p = table[lo];
    const q = table[hi];
    return p.x + ((q.x - p.x) * (y - p.y)) / (q.y - p.y || 1);
  };
  return { d, xAt, top, bottom };
}
