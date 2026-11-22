interface RangeSwitchProps {
  value: number;
  onChange: (days: number) => void;
  options?: number[];
  label?: string;
}

/** A segmented control, not a select: three choices fit on one line even on a phone. */
export function RangeSwitch({
  value,
  onChange,
  options = [7, 30, 90],
  label = 'Rentang hari',
}: RangeSwitchProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex flex-wrap gap-0.5 rounded-control border border-line-strong bg-surface p-0.5"
    >
      {options.map((days) => {
        const active = days === value;
        return (
          <button
            key={days}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(days)}
            className={`min-h-11 rounded-[0.375rem] px-3 text-sm font-semibold transition-colors ${
              active ? 'bg-accent text-accent-ink' : 'text-ink-soft hover:bg-sunken hover:text-ink'
            }`}
          >
            {days} hari
          </button>
        );
      })}
    </div>
  );
}
