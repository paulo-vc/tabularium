import type { ReactNode } from 'react';

/** Uma opção grande de tocar, com a marca do navegador. */
export function Choice({
  name,
  value,
  checked,
  onChoose,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChoose: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="has-checked:border-foreground has-checked:bg-accent has-focus-visible:ring-ring flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-md border px-3 py-1.5 has-focus-visible:ring-2">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChoose(value)}
        className="accent-foreground size-4 shrink-0"
      />
      <span className="min-w-0 truncate text-base">{children}</span>
    </label>
  );
}
