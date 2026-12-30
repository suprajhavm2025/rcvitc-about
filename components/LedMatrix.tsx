import s from "./LedMatrix.module.css";

/** An 8 by 8 LED matrix, like the ones at RevUp. */
export function LedMatrix({ rows }: { rows: string[] }) {
  return (
    <svg className={s.matrix} viewBox="0 0 80 80" aria-hidden="true">
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) => (
          <circle
            key={`${x}-${y}`}
            cx={x * 10 + 5}
            cy={y * 10 + 5}
            r="3.6"
            data-on={cell === "#"}
            style={{ transitionDelay: `${(x + y) * 22}ms`, animationDelay: `${(x + y) * 40}ms` }}
          />
        )),
      )}
    </svg>
  );
}
