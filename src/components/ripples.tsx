import { hexagon } from "@/lib/hexagon";

/** Nested hexagon outlines that fade outward. Decorative. */
export function Ripples({
  from,
  step,
  count,
  className,
  viewBox,
}: {
  from: number;
  step: number;
  count: number;
  className?: string;
  viewBox: string;
}) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
    >
      {Array.from({ length: count }, (_, i) => (
        <polygon
          key={i}
          points={hexagon(from + i * step)}
          opacity={0.28 * (1 - i / count)}
        />
      ))}
    </svg>
  );
}
