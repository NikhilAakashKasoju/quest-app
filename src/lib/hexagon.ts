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
