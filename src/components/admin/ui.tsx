import Link from "next/link";
import { teamStyle } from "@/lib/team-style";
import { Icon, type IconName } from "./icon";

export function PageHeader({
  title,
  description,
  back,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  back?: { href: string; label: string };
  /** The page's actions */
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-0.5">
      {back && (
        <Link
          href={back.href}
          className="-ml-0.5 inline-flex min-h-5.5 items-center gap-0.5 self-start text-sm text-muted hover:text-ink"
        >
          <Icon name="left" className="size-2" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h1 className="font-display text-4xl break-words">{title}</h1>
          {description && <div className="mt-0.5 text-muted">{description}</div>}
        </div>
        {children && <div className="flex flex-wrap gap-1">{children}</div>}
      </div>
    </header>
  );
}

export function Panel({
  title,
  note,
  action,
  flush = false,
  className = "",
  children,
}: {
  title?: string;
  note?: React.ReactNode;
  action?: React.ReactNode;
  /** Content, such as a table, that reaches the panel's edges */
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-card border border-line bg-surface ${className}`}
    >
      {(title || action) && (
        <div className="flex min-h-7 flex-wrap items-center justify-between gap-1 border-b border-line px-2 py-1">
          <div>
            {title && <h2 className="font-display text-xl">{title}</h2>}
            {note && <p className="text-sm text-muted">{note}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={flush ? "" : "p-2"}>{children}</div>
    </section>
  );
}

export function Stat({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  icon: IconName;
}) {
  return (
    <div className="flex flex-col rounded-card border border-line bg-surface p-2">
      <dt className="flex items-center justify-between gap-1 text-sm text-muted">
        {label}
        <Icon name={icon} />
      </dt>
      <dd className="tabular mt-1 font-display text-4xl">{value}</dd>
      {note && <dd className="tabular text-sm text-muted">{note}</dd>}
    </div>
  );
}

export function Badge({
  tone = "quiet",
  children,
}: {
  tone?: "quiet" | "strong" | "live" | "urgent";
  children: React.ReactNode;
}) {
  const tones = {
    quiet: "bg-ink/8",
    strong: "border border-ink",
    live: "bg-ink text-surface",
    urgent: "bg-urgent text-urgent-on",
  };
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-1 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]}`}
    >
      {tone === "live" && (
        <span aria-hidden="true" className="live-dot size-1 rounded-full bg-current" />
      )}
      {children}
    </span>
  );
}

/** A person's initials in a hexagon of their team's color. Decorative. */
export function Avatar({
  name,
  team,
  large = false,
}: {
  name: string;
  team?: string | null;
  large?: boolean;
}) {
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ""]
    .map((word) => [...(word ?? "")][0] ?? "")
    .join("");
  return (
    <span
      aria-hidden="true"
      style={teamStyle(team ?? undefined)}
      className={`hex grid shrink-0 place-items-center bg-[var(--c)] font-medium text-[var(--c-on)] uppercase ${large ? "h-10 w-[4.33rem] text-2xl" : "h-5 w-[2.165rem] text-xs"}`}
    >
      {initials}
    </span>
  );
}

/** A thin bar. The numbers beside it say the same thing in words. */
export function Meter({
  value,
  total,
  team,
}: {
  value: number;
  total: number;
  team?: string;
}) {
  const percent = total > 0 ? Math.min(100, (100 * value) / total) : 0;
  return (
    <span
      aria-hidden="true"
      style={teamStyle(team)}
      className="block h-1 w-full overflow-hidden rounded-full bg-ink/10"
    >
      <span
        className="block h-full rounded-full bg-[var(--c)]"
        style={{ width: `${percent}%` }}
      />
    </span>
  );
}

export function Empty({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-1 px-2 py-6 text-center">
      <Icon name={icon} className="size-4 text-muted" />
      <p className="font-display text-xl">{title}</p>
      {children && <div className="text-sm text-muted">{children}</div>}
    </div>
  );
}

/** A table that scrolls inside its panel instead of stretching the page. */
export function TableFrame({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="admin-table overflow-x-auto"
    >
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  );
}

export function Pager({
  page,
  pages,
  href,
}: {
  page: number;
  pages: number;
  href: (page: number) => string;
}) {
  if (pages <= 1) return null;
  const step = "inline-flex min-h-5.5 items-center gap-0.5 px-1 text-sm hover:underline";
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between border-t border-line px-1"
    >
      {page > 1 ? (
        <Link href={href(page - 1)} className={step}>
          <Icon name="left" className="size-2" />
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="tabular text-sm text-muted">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={step}>
          Next
          <Icon name="right" className="size-2" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
