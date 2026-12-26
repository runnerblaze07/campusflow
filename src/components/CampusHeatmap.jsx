import { Building2 } from "lucide-react";

const STATUS_STYLES = {
  healthy: {
    label: "Healthy",
    dot: "bg-emerald-500",
    text: "text-emerald-400",
  },
  warning: {
    label: "Warning",
    dot: "bg-amber-500",
    text: "text-amber-400",
  },
  critical: {
    label: "Critical",
    dot: "bg-red-500",
    text: "text-red-400",
  },
};

export default function CampusHeatmap({ blocks = [], onSelectBlock }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-indigo-400" />
          <h2 className="text-sm font-semibold tracking-tight text-zinc-100">
            Campus Block Status
          </h2>
        </div>
        <div className="flex items-center gap-3 text-xs text-zinc-400">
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
          const isInteractive = typeof onSelectBlock === "function";
          const Component = isInteractive ? "button" : "div";

          return (
            <Component
              key={block.id}
              type={isInteractive ? "button" : undefined}
              onClick={isInteractive ? () => onSelectBlock(block) : undefined}
              className={`flex flex-col justify-between rounded-lg border border-zinc-800 bg-zinc-900/70 p-4 text-left transition-colors ${
                isInteractive
                  ? "cursor-pointer hover:border-indigo-500/50 hover:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-medium text-zinc-100">
                    {block.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">{block.type}</p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-medium ${status.text}`}
                >
                  <span className={`h-2 w-2 rounded-full ${status.dot}`} />
                  {status.label}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs">
                <span className="text-zinc-400">
                  Open:{" "}
                  <span className="font-medium text-zinc-200">
                    {block.openTickets}
                  </span>
                </span>
                <span className="text-zinc-400">
                  Critical:{" "}
                  <span
                    className={`font-medium ${
                      block.criticalTickets > 0
                        ? "text-red-400"
                        : "text-zinc-300"
                    }`}
                  >
                    {block.criticalTickets}
                  </span>
                </span>
              </div>
            </Component>
          );
        })}
      </div>
    </section>
  );
}
