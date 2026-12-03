const PATHS = {
  overview: ["M12 3 20 7.500v9L12 21l-8-4.500v-9Z", "M12 3v18M4 7.500l16 9M20 7.500l-16 9"],
  people: ["M9 4.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7Z", "M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 5a3 3 0 0 1 0 6M18 14.500c2 .8 3.200 2.700 3.500 5.500"],
  teams: ["M12 3 20 7.500v9L12 21l-8-4.500v-9Z"],
  events: ["M4 6h16v14H4Z", "M4 10h16M8 3v4M16 3v4"],
  alerts: ["M6 10a6 6 0 1 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7ZM10 20h4"],
  content: ["M6 3h8l4 4v14H6Z", "M14 3v4h4M9 12h6M9 16h6"],
  exports: ["M12 4v11M8 11l4 4 4-4M4 19h16"],
  audit: ["M12 3 20 6v6c0 4-3 7-8 9-5-2-8-5-8-9V6Z", "m9 12 2 2 4-4"],
  phone: ["M8 3h8v18H8Z", "M11 18h2"],
  logout: ["M10 4H5v16h5M14 8l4 4-4 4M18 12H9"],
  menu: ["M4 7h16M4 12h16M4 17h16"],
  plus: ["M12 5v14M5 12h14"],
  check: ["m5 12 4.500 4.500L19 7"],
  search: ["M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13Z", "m15.500 15.500 4.500 4.500"],
  screen: ["M3 5h18v11H3Z", "M9 20h6M12 16v4"],
  edit: ["M4 20l1-4L16 5l3 3L8 19Z"],
  copy: ["M9 9h11v11H9Z", "M15 9V4H4v11h5"],
  right: ["m9 5 7 7-7 7"],
  left: ["m15 5-7 7 7 7"],
  up: ["m5 15 7-7 7 7"],
  down: ["m5 9 7 7 7-7"],
  star: ["m12 3 2.700 5.800 6.300.7-4.700 4.300 1.300 6.200L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.7Z"],
  alert: ["M12 3.500 21.500 20h-19Z", "M12 10v4.500M12 17.200v.1"],
  signup: ["M10 4.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7Z", "M3.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M19 7v6M16 10h6"],
  move: ["M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"],
} as const;

export type IconName = keyof typeof PATHS;

/** The app's line icons, in the current color. Decorative. */
export function Icon({
  name,
  className = "size-2.5",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
