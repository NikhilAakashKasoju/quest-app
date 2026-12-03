// Events are entered and shown in India time, wherever the server runs.
const ZONE = "Asia/Kolkata";

/** "2026-12-03T18:30" (from a datetime-local input) to an instant. */
export const parseIst = (local: string) => new Date(`${local}:00+05:30`);

/** The value for a datetime-local input. */
export const toIstInput = (date: Date) =>
  new Date(date.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 16);

const dayTime = new Intl.DateTimeFormat("en-IN", {
  timeZone: ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
const time = new Intl.DateTimeFormat("en-IN", {
  timeZone: ZONE,
  hour: "numeric",
  minute: "2-digit",
});

const full = new Intl.DateTimeFormat("en-IN", {
  timeZone: ZONE,
  dateStyle: "medium",
  timeStyle: "medium",
});

export const formatDateTime = (date: Date, withYear = false) =>
  (withYear ? full : dayTime).format(date);
export const formatTime = (date: Date) => time.format(date);

const part = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: ZONE, ...options });
const parts = {
  day: part({ day: "numeric" }),
  month: part({ month: "short" }),
  weekday: part({ weekday: "short" }),
};

export const dateParts = (date: Date) => ({
  day: parts.day.format(date),
  month: parts.month.format(date),
  weekday: parts.weekday.format(date),
});
