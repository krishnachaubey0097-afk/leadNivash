import clsx from 'clsx';

export interface FilterChipOption<T extends string> {
  label: string;
  value: T;
}

export interface LeadFilterChipsProps<T extends string> {
  chips: Array<FilterChipOption<T>>;
  activeValue: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Reusable pill filter chip row shared across Buyers, Properties, and list toolbars.
 */
export function LeadFilterChips<T extends string>({
  chips,
  activeValue,
  onChange,
  className,
}: LeadFilterChipsProps<T>) {
  return (
    <div className={clsx('flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5', className)}>
      {chips.map((chip) => {
        const isActive = activeValue === chip.value;
        return (
          <button
            key={chip.value}
            type="button"
            onClick={() => onChange(chip.value)}
            className={clsx(
              'px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 whitespace-nowrap min-h-[36px] border cursor-pointer',
              isActive
                ? 'bg-ink-black text-lime border-ink-black shadow-2xs'
                : 'bg-white text-ink-700 border-line hover:bg-cream hover:text-ink-900'
            )}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
