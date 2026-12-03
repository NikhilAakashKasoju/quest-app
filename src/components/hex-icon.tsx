import { hexagon } from "@/lib/hexagon";

/** A line icon on a 24-unit grid, inside a filled hexagon. Decorative. */
export function HexIcon({
  paths,
  urgent = false,
  className,
}: {
  paths: readonly string[];
  urgent?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="-24 -24 48 48"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke={urgent ? "var(--urgent-on)" : "var(--c-on)"}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon
        points={hexagon(23)}
        fill={urgent ? "var(--urgent)" : "var(--c)"}
        stroke="none"
      />
      <g transform="translate(-12 -12)">
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
