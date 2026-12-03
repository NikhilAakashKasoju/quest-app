export function TeamChip({ slug, name }: { slug: string; name: string }) {
  return (
    <span
      className="inline-block rounded-control px-1 py-0.5 text-xs whitespace-nowrap"
      style={{
        background: `var(--team-${slug}-tint)`,
        color: `var(--team-${slug}-text)`,
      }}
    >
      {name}
    </span>
  );
}
