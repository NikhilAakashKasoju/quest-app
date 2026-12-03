import { hexagon } from "@/lib/hexagon";

const MAX_RINGS = 12;

/** One ring per event, lit for those attended. Decorative. */
export function AttendanceRings({
  attended,
  assigned,
}: {
  attended: number;
  assigned: number;
}) {
  if (assigned === 0) return null;
  const rings = Math.min(assigned, MAX_RINGS);
  const lit = Math.round((attended / assigned) * rings);
  return (
    <svg
      viewBox="-132 -132 264 264"
      aria-hidden="true"
      className="w-full max-w-33"
      fill="none"
    >
      {Array.from({ length: rings }, (_, i) => (
        <polygon
          key={i}
          points={hexagon(128 - (rings - 1 - i) * Math.min(9, 72 / rings))}
          stroke={i < lit ? "var(--c)" : "var(--line)"}
          strokeWidth={i < lit ? 3 : 1.5}
          className="light"
          style={{ animationDelay: `${i * 60}ms` }}
        />
      ))}
      <text
        textAnchor="middle"
        y="14"
        fill="var(--c-text)"
        className="tabular font-display text-[40px]"
      >
        {attended}
      </text>
    </svg>
  );
}
