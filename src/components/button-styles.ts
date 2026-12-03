export const buttonClass =
  "flex min-h-7 w-full cursor-pointer items-center justify-center rounded-full bg-ink px-3 py-1.5 font-medium text-surface transition-opacity hover:opacity-85 disabled:opacity-50";
export const linkClass =
  "inline-flex min-h-6 cursor-pointer items-center justify-center underline underline-offset-4";

// Admin pages: compact, and one primary button per page.
const admin =
  "inline-flex min-h-5.5 cursor-pointer items-center justify-center gap-1 rounded-control px-2 text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-default disabled:opacity-50";
export const primaryClass = `${admin} bg-ink text-surface hover:bg-ink/85`;
export const secondaryClass = `${admin} border border-line bg-surface hover:bg-ink/6`;
export const dangerClass = `${admin} border border-urgent text-urgent-text hover:bg-urgent hover:text-urgent-on`;
export const inputClass =
  "min-h-5.5 w-full rounded-control border border-muted bg-surface px-1.5 text-sm";
