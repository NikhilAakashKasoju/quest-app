import type { RichNode } from "./content";

export type SafetySection = {
  title: string;
  icon: readonly string[];
  urgent: boolean;
  nodes: RichNode[];
};

const ICONS: [RegExp, readonly string[]][] = [
  [/quiet|silence|night/i, ["M19 14.5A8 8 0 0 1 9.5 5 8 8 0 1 0 19 14.5Z"]],
  [/prohibit|not allowed|banned/i, ["M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Z", "m6 6 12 12"]],
  [/contact|emergenc|help/i, ["M6 4h3l1.5 4-2 1.5c1 2.5 3 4.5 5.500 5.500l1.500-2 4 1.500v3c-8 2-15.500-6-13.500-13.500Z"]],
  [/\bid\b|stay|accommodation/i, ["M4 6h16v12H4Z", "M8.5 10a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM6.500 15.500c.5-1.500 3.500-1.500 4 0M13.500 10.500h4M13.500 13.500h4"]],
  [/participat|meditat|satsang/i, ["M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z", "M12 9v5M12 10c-3 1-4 3-5 5M12 10c3 1 4 3 5 5M4 19c3-3 6-4 8-4s5 1 8 4c-5 .8-11 .8-16 0Z"]],
  [/phone|device/i, ["M8 3.500h8v17H8Z", "M11 17.500h2M4 4l16 16"]],
  [/dress|cloth/i, ["M9 4 5 7l2 3 2-1v11h6V9l2 1 2-3-4-3c-1 2-5 2-6 0Z"]],
  [/conduct|respect|behaviour/i, ["M12 20C5 15 4 11 6 8.500c2-2 5-1 6 1 1-2 4-3 6-1 2 2.500 1 6.500-6 11.500Z"]],
  [/care|ashram|environment/i, ["M5 19C5 10 10 5 19 5c0 9-5 14-14 14Z", "M5 19l8-8"]],
  [/health|medical|first aid/i, ["M5 9c4-2.500 10-2.500 14 0v5c-2 4-12 4-14 0Z", "M9 12h6M9 14.500h6"]],
  [/transport|travel|getting/i, ["M4 15v-3l2-5h12l2 5v5H4Z", "M4 12h16M7.500 15v.01M16.500 15v.01"]],
];
const SHIELD = ["M12 3 20 6v6c0 4-3 7-8 9-5-2-8-5-8-9V6Z"];

export const textOf = (node: RichNode): string =>
  node.text ?? (node.content ?? []).map(textOf).join("");

// An emoji typed before a title is replaced by the app's own icon.
const cleanTitle = (title: string) =>
  title.replace(/^[^\p{L}\p{N}]+/u, "").trim() || title;

const isEmpty = (node: RichNode) =>
  node.type === "paragraph" && !textOf(node).trim();

/**
 * Splits the admin's text at its subheadings. A main heading and what comes
 * before the first subheading introduce the page.
 */
export function splitSafety(doc: RichNode) {
  const nodes = (doc.content ?? []).filter((node) => !isEmpty(node));
  // Text written with main headings only is split at those instead.
  const level = nodes.some((n) => n.type === "heading" && n.attrs?.level === 3)
    ? 3
    : 2;
  const intro: RichNode[] = [];
  const sections: SafetySection[] = [];
  for (const node of nodes) {
    if (node.type === "heading" && (node.attrs?.level ?? 2) === level) {
      const title = cleanTitle(textOf(node));
      const icon = ICONS.find(([pattern]) => pattern.test(title));
      sections.push({
        title,
        icon: icon?.[1] ?? SHIELD,
        urgent: icon === ICONS[1],
        nodes: [],
      });
    } else (sections.at(-1)?.nodes ?? intro).push(node);
  }
  return { intro, sections };
}

/** "9:30 PM to 5:30 AM" in a title, for the quiet-time clock. */
export function quietHours(title: string) {
  const match = title.match(
    /^(quiet.*?)[:,–—-]?\s*(\d{1,2}(?::\d{2})?\s*[ap]m)\s*(?:to|–|—|-)\s*(\d{1,2}(?::\d{2})?\s*[ap]m)/i,
  );
  if (!match) return null;
  const minutes = (time: string) => {
    const [, h, m = "0", half] = time.match(/(\d+)(?::(\d+))?\s*([ap])m/i)!;
    return ((Number(h) % 12) + (half.toLowerCase() === "p" ? 12 : 0)) * 60 + Number(m);
  };
  const share =
    ((minutes(match[3]) - minutes(match[2]) + 1440) % 1440) / 1440;
  return { title: match[1].trim(), from: match[2], to: match[3], share };
}
