"use client";

// A small hand-rolled bar chart: no charting library needed for a handful
// of day-buckets or status categories. Bars carry height (magnitude) and a
// hover tooltip (exact value); x-axis labels are always visible since
// they're categorical identity, not values — the one thing that's
// "selective" here is whether a number sits permanently above every bar
// (fine for a handful of categories, noisy for a dense day-series, so
// `showValues` defaults off and callers opt in only for short series).
export function BarChart({
  data,
  color = "bg-brand-500",
  height = 120,
  showValues = false,
}: {
  data: { label: string; value: number; tooltip: string; color?: string }[];
  color?: string;
  height?: number;
  showValues?: boolean;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const barAreaHeight = height - 20;

  return (
    <div className="flex items-end gap-1.5" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="group relative flex h-full flex-1 flex-col items-center justify-end">
          {showValues && (
            <span className="mb-1 text-[10px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {d.value}
            </span>
          )}
          <div className="flex w-full flex-1 items-end">
            <div
              className={`w-full rounded-t transition-all ${d.value > 0 ? d.color ?? color : "bg-transparent"}`}
              style={{ height: d.value > 0 ? Math.max(3, (d.value / max) * barAreaHeight) : 0 }}
            />
          </div>
          <span className="mt-1.5 whitespace-nowrap text-[10px] text-slate-400">{d.label}</span>

          <div className="pointer-events-none absolute -top-7 z-10 hidden whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow-popover group-hover:block dark:bg-slate-700">
            {d.tooltip}
          </div>
        </div>
      ))}
    </div>
  );
}
