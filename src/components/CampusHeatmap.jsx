import { Building2 } from "lucide-react";

const STATUS_STYLES = {
  healthy: {
    label: "Healthy",
    dot: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  warning: {
    label: "Warning",
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
  },
  critical: {
    label: "Critical",
    dot: "bg-red-500",
    text: "text-red-600 dark:text-red-400",
  },
};

export default function CampusHeatmap({
  blocks = [],
  selectedBlock = null,
  onSelectBlock,
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Campus Block Status
          </h2>
        </div>
        <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
          {Object.entries(STATUS_STYLES).map(([key, style]) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${style.dot}`} />
              {style.label}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {blocks.map((block) => {
          const status = STATUS_STYLES[block.status] ?? STATUS_STYLES.healthy;
          const isSelected = selectedBlock === block.name;

          return (
            <button
              key={block.id}
              type="button"
              onClick={() =>
                onSelectBlock?.(isSelected ? null : block.name)
              }
              aria-pressed={isSelected}
              className={`flex cursor-pointer flex-col justify-between rounded-lg border p-4 text-left transition-colors focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                isSelected
                  ? "border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500/40 dark:bg-indigo-950/30"
                  : "border-zinc-200 bg-white hover:border-indigo-400/60 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-indigo-500/50 dark:hover:bg-zinc-900"
              }`}
            >
              <div className="flex w-full items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {block.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {block.type}
                  </p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-medium ${status.text}`}
                >
                  <span className={`h-2 w-2 rounded-full ${status.dot}`} />
                  {status.label}
                </span>
              </div>

              <div className="mt-4 flex w-full items-center justify-between border-t border-zinc-200/80 pt-3 text-xs dark:border-zinc-800/80">
                <span className="text-zinc-500 dark:text-zinc-400">
                  Open:{" "}
                  <span className="font-medium tabular-nums text-zinc-900 dark:text-zinc-200">
                    {block.openTickets}
                  </span>
                </span>
                <span className="text-zinc-500 dark:text-zinc-400">
                  Critical:{" "}
                  <span
                    className={`font-medium tabular-nums ${
                      block.criticalTickets > 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-zinc-700 dark:text-zinc-300"
                    }`}
                  >
                    {block.criticalTickets}
                  </span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
