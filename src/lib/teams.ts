/** The six teams, in hexagon order (clockwise from the top right). */
export const TEAMS = [
  { slug: "bold", name: "The Bold", color: "#C8102E", emblem: "lion", motto: "We stand with conviction." },
  { slug: "brave", name: "The Brave", color: "#1F4FD8", emblem: "shield", motto: "Steady hearts, every step." },
  { slug: "fearless", name: "The Fearless", color: "#D99A00", emblem: "flame-crown", motto: "We rise with confidence." },
  { slug: "unbound", name: "The Unbound", color: "#7B3FE4", emblem: "wings", motto: "Imagine freely, soar together." },
  { slug: "trailblazers", name: "The Trailblazers", color: "#F2561D", emblem: "comet", motto: "First to light the way." },
  { slug: "pathfinders", name: "The Pathfinders", color: "#0E9F8A", emblem: "compass", motto: "We discover the way forward." },
] as const;

export type TeamSlug = (typeof TEAMS)[number]["slug"];
