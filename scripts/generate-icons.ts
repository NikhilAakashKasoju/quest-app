import { writeFile } from "node:fs/promises";
import sharp from "sharp";
import { IVORY } from "../src/lib/brand";
import { hexagonFacets } from "../src/lib/hexagon";
import { TEAMS } from "../src/lib/teams";

const FACETS = hexagonFacets();

/** `half` is half the view box: larger values leave more padding. */
function mark(half: number, background?: string) {
  const size = half * 2;
  const facets = TEAMS.map(
    (team, i) => `  <polygon points="${FACETS[i]}" fill="${team.color}"/>`,
  ).join("\n");
  const rect = background
    ? `  <rect x="${-half}" y="${-half}" width="${size}" height="${size}" fill="${background}"/>\n`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-half} ${-half} ${size} ${size}">\n${rect}${facets}\n</svg>\n`;
}

async function png(svg: string, size: number, path: string) {
  await sharp(Buffer.from(svg), { density: 600 })
    .resize(size, size)
    .png()
    .toFile(path);
}

async function main() {
  await writeFile("src/app/icon.svg", mark(50));
  await writeFile("public/icons/quest-app-mark.svg", mark(50));
  await png(mark(50), 192, "public/icons/icon-192.png");
  await png(mark(50), 512, "public/icons/icon-512.png");
  // Maskable: the mark stays inside the central 80% safe circle.
  await png(mark(66, IVORY), 512, "public/icons/icon-maskable-512.png");
  await png(mark(60, IVORY), 180, "src/app/apple-icon.png");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
