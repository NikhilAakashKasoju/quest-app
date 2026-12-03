const TAN_30 = Math.tan(Math.PI / 6);
const COS_30 = Math.cos(Math.PI / 6);

/**
 * Points for the six facets of a flat-sided, point-up hexagon centred on
 * (0, 0), clockwise from the top right. `inner` and `outer` are distances
 * from the centre to the edge midpoints; `gap` is the space between facets.
 */
export function hexagonFacets(outer = 43, inner = 13, gap = 2.5): string[] {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = ((-60 + i * 60) * Math.PI) / 180;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const half = (d: number) => d * TAN_30 - gap / 2 / COS_30;
    const point = (d: number, side: number) =>
      `${(d * cos - side * sin).toFixed(2)},${(d * sin + side * cos).toFixed(2)}`;
    return [
      point(inner, -half(inner)),
      point(outer, -half(outer)),
      point(outer, half(outer)),
      point(inner, half(inner)),
    ].join(" ");
  });
}

const HEIGHT = Math.sqrt(3) / 2;

/** A whole point-up hexagon centred on (0, 0); `r` reaches its points. */
export function hexagon(r: number): string {
  const x = (r * HEIGHT).toFixed(2);
  return `0,${-r} ${x},${-r / 2} ${x},${r / 2} 0,${r} -${x},${r / 2} -${x},${-r / 2}`;
}

const BANDS = 10;
const STEP = 3;
const BAND = 2.2;

/** Each facet as ten bands, lit from the centre: one band is 10 points. */
export function scoreBands(scores: number[]) {
  const bands = Array.from({ length: BANDS }, (_, k) => {
    const inner = 13 + k * STEP;
    const base = hexagonFacets(inner + BAND, inner, 2.2);
    return { k, inner, base };
  });
  return scores.map((score, facet) =>
    bands.map(({ k, inner, base }) => {
      const part = Math.max(0, Math.min(1, score / BANDS - k));
      return {
        base: base[facet],
        lit:
          part > 0
            ? hexagonFacets(inner + BAND * Math.max(part, 0.08), inner, 2.2)[
                facet
              ]
            : null,
        delay: `${k * 45}ms`,
      };
    }),
  );
}
