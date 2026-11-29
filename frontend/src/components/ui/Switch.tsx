interface SwitchProps {
  checked: boolean
  label: string
  onCheckedChange: (checked: boolean) => void
}

export function Switch({ checked, label, onCheckedChange }: SwitchProps) {
  return (
    <span className="relative inline-flex h-6 w-10 shrink-0 items-center">
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(event) => onCheckedChange(event.target.checked)}
        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-muted/60 bg-muted/60 peer-checked:border-brand peer-checked:bg-brand peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand motion-safe:transition-colors"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1 h-4 w-4 rounded-full bg-white shadow-sm peer-checked:translate-x-4 motion-safe:transition-transform"
      />
    </span>
  )
}
