import s from "./LineBot.module.css";

/** The robot, seen from above and facing up. Sensor LEDs are lit by the timeline. */
export function LineBot() {
  return (
    <svg className={s.bot} viewBox="-48 -62 96 124" aria-hidden="true">
      <path className={s.beam} d="M-14 -46 L-40 -118 H40 L14 -46Z" />
      {[[-38, -30], [24, -30], [-38, 16], [24, 16]].map(([x, y]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
          <rect className={s.tyre} width="14" height="28" rx="4" />
          <path className={s.tread} d="M7 1V27" />
        </g>
      ))}
      <path className={s.axle} d="M-24 -16H24M-24 30H24" />
      <path className={s.plate} d="M-18 -44H18L23 -36V44Q23 50 17 50H-17Q-23 50 -23 44V-36Z" />
      <rect className={s.sensorBar} x="-20" y="-56" width="40" height="8" rx="2" />
      {[-2, -1, 0, 1, 2].map((i) => (
        <circle key={i} data-led="" className={s.led} cx={i * 7.5} cy="-52" r="2.2" />
      ))}
      <g className={s.eyes}>
        <rect x="-19" y="-43" width="38" height="14" rx="3" />
        <circle cx="-10" cy="-36" r="5.5" />
        <circle cx="10" cy="-36" r="5.5" />
      </g>
      <rect className={s.board} x="-15" y="-22" width="30" height="36" rx="2" />
      <path className={s.pins} d="M-12 -19V11M12 -19V11" />
      <rect className={s.chip} x="-5" y="-12" width="10" height="20" rx="1" />
      <path className={s.wire} d="M-12 -15C-24 -20 -20 -30 -10 -30M12 -11C24 -16 20 -28 10 -30M-9 14C-10 22 -4 22 -5 28M9 14C10 24 3 20 5 28" />
      <rect className={s.battery} x="-14" y="26" width="28" height="18" rx="2" />
      <path className={s.charge} d="M-9 31V39M-4 31V39M1 31V39" />
    </svg>
  );
}
