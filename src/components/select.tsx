export function Select({
  label,
  options,
  ...props
}: React.ComponentProps<"select"> & {
  label: string;
  options: readonly (readonly [value: string, label: string])[];
}) {
  return (
    <label className="flex flex-col gap-0.5 text-sm">
      {label}
      <select
        {...props}
        className="min-h-6 rounded-control border border-muted bg-surface px-1"
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
