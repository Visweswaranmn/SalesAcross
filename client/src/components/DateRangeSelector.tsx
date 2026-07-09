import { type DateRangePreset, type DateRangeValue, presetToRange, toDateInputValue, fromDateInputValue } from "../utils/dateRanges";
import { DatePicker } from "./ui/DatePicker";

interface DateRangeSelectorProps {
  preset: DateRangePreset;
  range: DateRangeValue;
  onChange: (preset: DateRangePreset, range: DateRangeValue) => void;
}

const PRESETS: { value: DateRangePreset; label: string }[] = [
  { value: "thisMonth", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "thisQuarter", label: "This quarter" },
  { value: "custom", label: "Custom range" },
];

export function DateRangeSelector({ preset, range, onChange }: DateRangeSelectorProps) {
  function handlePresetClick(next: DateRangePreset) {
    if (next === "custom") {
      onChange("custom", range);
    } else {
      onChange(next, presetToRange(next));
    }
  }

  function handleCustomFromChange(value: string) {
    onChange("custom", { from: fromDateInputValue(value), to: range.to });
  }

  function handleCustomToChange(value: string) {
    onChange("custom", { from: range.from, to: fromDateInputValue(value, true) });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-xl border border-border bg-surface p-1">
        {PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => handlePresetClick(p.value)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              preset === p.value ? "bg-primary-600 text-white shadow-soft" : "text-ink-muted hover:bg-surface-hover hover:text-ink"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {preset === "custom" && (
        <div className="flex items-center gap-2">
          <DatePicker value={toDateInputValue(range.from)} onChange={handleCustomFromChange} maxDate={toDateInputValue(range.to)} />
          <span className="text-sm text-ink-muted">to</span>
          <DatePicker value={toDateInputValue(range.to)} onChange={handleCustomToChange} minDate={toDateInputValue(range.from)} />
        </div>
      )}
    </div>
  );
}
