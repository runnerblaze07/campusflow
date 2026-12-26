const STATUS_DOT = {
  healthy: "bg-[#72B0AB]",
  warning: "bg-[#C99B4E]",
  critical: "bg-[#C86D62]",
};

export default function CampusHeatmap({
  blocks = [],
  issues,
  selectedBlock = null,
  onSelectBlock,
}) {
  return (
    <section className="rounded-3xl border border-[#E6D8C5] bg-[#FFFCF8] p-5 dark:border-[#52463F] dark:bg-[#3F352F]">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-tight text-[#2E2925] dark:text-[#F5ECE2]">
          Campus Block Status
        </h2>

        <div className="flex items-center gap-3 text-[11px] text-[#73685E] dark:text-[#C2B2A5]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#72B0AB]" />
            Healthy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#C99B4E]" />
            Warning
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#C86D62]" />
            Critical
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {blocks.map((block) => {
          const dotClass = STATUS_DOT[block.status] || STATUS_DOT.healthy;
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
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                isSelected
                  ? "border-[#72B0AB] bg-[#72B0AB]/15 ring-1 ring-[#72B0AB]"
                  : "border-[#E6D8C5]/80 bg-[#F6EDE0]/50 hover:border-[#72B0AB] dark:border-[#52463F] dark:bg-[#352C27] dark:hover:border-[#72B0AB]"
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[#2E2925] dark:text-[#F5ECE2]">
                  {block.name}
                </p>
                <p className="text-[11px] text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                  {liveOpenCount} open
                </p>
              </div>
              <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
