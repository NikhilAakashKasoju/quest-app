import { inputClass } from "./button-styles";

export function Select({
  label,
  options,
  ...props
}: React.ComponentProps<"select"> & {
  label: string;
  options: readonly (readonly [value: string, label: string])[];
}) {
  return (
    <label className="flex min-w-0 flex-col gap-0.5 text-sm">
      <span className="text-muted">{label}</span>
      <select {...props} className={inputClass}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
