export interface ChipOption {
  id: string
  label: string
}

export interface ChipMultiSelectProps {
  options: ChipOption[]
  value: string[]
  onChange: (next: string[]) => void
  /** Label shown above the chips. */
  label?: string
}

/** Multi-select rendered as toggleable pills; values are ids of the selected options. */
export default function ChipMultiSelect({ options, value, onChange, label }: ChipMultiSelectProps) {
  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  }

  return (
    <div>
      {label ? <span className="mb-1.5 block text-sm font-medium text-muted">{label}</span> : null}
      <div className="mt-1 flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = value.includes(option.id)
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => toggle(option.id)}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                selected
                  ? 'border-primary-500 bg-primary-500/10 font-medium text-accent'
                  : 'border-line bg-tile text-strong hover:border-primary-200'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
