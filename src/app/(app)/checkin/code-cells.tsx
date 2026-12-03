import { useEffect, useRef } from "react";

const CELLS = [0, 1, 2, 3, 4, 5];

const tidy = (value: string) =>
  value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);

/** Six hexagons over one real input, so typing and pasting work as usual. */
export function CodeCells({
  code,
  onChange,
}: {
  code: string;
  onChange: (code: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  // On a slow phone, letters may be typed before React starts.
  const start = useRef(onChange);
  useEffect(() => {
    const typed = tidy(input.current?.value ?? "");
    if (typed) start.current(typed);
  }, []);
  return (
    <div className="relative mx-auto grid w-full max-w-36 grid-cols-3 gap-1 rounded-control has-focus-visible:outline-2 has-focus-visible:outline-offset-8">
      {CELLS.map((i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`hex grid aspect-[0.866] place-items-center font-display text-4xl transition-colors ${code[i] ? "bg-[var(--c)] text-[var(--c-on)]" : i === code.length ? "bg-[var(--c-tint)]" : "bg-line"}`}
        >
          {code[i]}
        </span>
      ))}
      <input
        ref={input}
        name="code"
        aria-label="Event code"
        value={code}
        onChange={(event) => onChange(tidy(event.target.value))}
        onSelect={({ currentTarget }) => {
          // The cursor isn't visible, so a tap never leaves it mid-code.
          const end = currentTarget.value.length;
          if (
            currentTarget.selectionStart === currentTarget.selectionEnd &&
            currentTarget.selectionEnd !== end
          ) {
            currentTarget.setSelectionRange(end, end);
          }
        }}
        required
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="absolute inset-0 size-full cursor-pointer border-0 bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  );
}
