import { Building2 } from "lucide-react";

const STATUS_STYLES = {
  healthy: {
    label: "Healthy",
    dot: "bg-[#72B0AB]",
    text: "text-[#4D8B86] dark:text-[#72B0AB]",
  },
  warning: {
    label: "Warning",
    dot: "bg-amber-500",
    text: "text-amber-700 dark:text-amber-300",
  },
  critical: {
    label: "Critical",
    dot: "bg-red-500",
    text: "text-red-600 dark:text-red-400",
  },
};

export default function CampusHeatmap({
  blocks = [],
  issues,
  selectedBlock = null,
  onSelectBlock,
}) {
  return (
    <section className="rounded-3xl border border-[#EEDBBF] bg-white p-5 dark:border-[#35302B] dark:bg-[#262320]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFEDD1] text-[#161616]">
            <Building2 className="h-4 w-4" />
          </span>
          <h2 className="text-base font-semibold tracking-tight text-[#161616] dark:text-white">
            Campus Block Status
          </h2>
        </div>

        <div className="flex items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
          {Object.entries(STATUS_STYLES).map(([key, style]) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${style.dot}`} />
              {style.label}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {blocks.map((block) => {
          const style = STATUS_STYLES[block.status] || STATUS_STYLES.healthy;
          const isSelected =
            selectedBlock &&
            (selectedBlock === block.name || selectedBlock?.name === block.name);

          const liveOpenCount = Array.isArray(issues)
            ? issues.filter(
                (i) =>
                  String(i.status).toLowerCase() !== "resolved" &&
                  String(i.location || "")
                    .toLowerCase()
                    .includes(String(block.name || "").toLowerCase())
              ).length
            : block.openTickets ?? block.openIssues ?? 0;

          return (
            <button
              key={block.name}
              type="button"
              onClick={() => onSelectBlock?.(block.name)}
              className={`group flex flex-col justify-between rounded-2xl border p-3 text-left transition-all ${
                isSelected
                  ? "border-[#72B0AB] bg-[#72B0AB]/15 ring-1 ring-[#72B0AB]"
                  : "border-[#EEDBBF] bg-[#FFF8EE]/70 hover:border-[#72B0AB] dark:border-[#35302B] dark:bg-[#1F1D1B] dark:hover:border-[#72B0AB]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-[#161616] dark:text-white">
                  {block.name}
                </span>
                <span className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11px] tabular-nums">
                <span className={`font-medium ${style.text}`}>{style.label}</span>
                <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-[#161616] dark:bg-[#262320] dark:text-[#FFEDD1]">
                  {liveOpenCount} open
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
