const CODE = /^[A-HJKMNP-Z2-9]{6}$/;

/** Accepts a typed code or a scanned check-in address. */
export function parseCheckinCode(input: string): string | null {
  const text = input.trim();
  let code = text;
  if (/^https?:\/\//i.test(text)) {
    try {
      code = new URL(text).searchParams.get("code") ?? "";
    } catch {
      return null;
    }
  }
  code = code.replace(/[\s-]/g, "").toUpperCase();
  return CODE.test(code) ? code : null;
}
