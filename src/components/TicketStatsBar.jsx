export default function TicketStatsBar({
  issues = [],
  criticalOnly = false,
  onToggleCritical,
}) {
  const openTickets = issues.filter((i) => i.status !== "Resolved").length;
  const criticalUrgent = issues.filter(
    (i) => i.status !== "Resolved" && (i.priority === "Critical" || i.slaHours <= 2)
  ).length;
  const clusteredCount = issues.filter((i) => (i.duplicateCount ?? 1) > 1).length;
  const resolvedCount = issues.filter((i) => i.status === "Resolved").length;

  const stats = [
    {
      label: "Open Tickets",
      value: openTickets,
      sub: `${issues.length} total`,
      valueClass: "text-[#2E2925] dark:text-[#F5ECE2]",
      interactive: false,
    },
    {
      label: "Critical (≤2h SLA)",
      value: criticalUrgent,
      sub: criticalOnly ? "Filtered • Click to reset" : "Click to filter",
      valueClass:
        criticalUrgent > 0
          ? "text-[#B55B50] dark:text-[#E28A7F]"
          : "text-[#2E2925] dark:text-[#F5ECE2]",
      interactive: true,
    },
    {
      label: "Clustered",
      value: clusteredCount,
      sub: "Duplicate groups",
      valueClass: "text-[#3F7A75] dark:text-[#72B0AB]",
      interactive: false,
    },
    {
      label: "Resolved",
      value: resolvedCount,
      sub: "Completed",
      valueClass: "text-[#2E2925] dark:text-[#F5ECE2]",
      interactive: false,
    },
  ];

  return (
    <div className="grid grid-cols-2 divide-y divide-[#E6D8C5] overflow-hidden rounded-2xl border border-[#E6D8C5] bg-[#FFFCF8] lg:grid-cols-4 lg:divide-x lg:divide-y-0 dark:divide-[#52463F] dark:border-[#52463F] dark:bg-[#3F352F]">
      {stats.map((stat) => {
        if (stat.interactive) {
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => onToggleCritical?.()}
              className={`px-5 py-3.5 text-left transition-colors ${
                criticalOnly
                  ? "bg-[#72B0AB]/15 ring-1 ring-inset ring-[#72B0AB]"
                  : "hover:bg-[#F6EDE0]/60 dark:hover:bg-[#352C27]/60"
              }`}
            >
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
                {stat.label}
              </p>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span
                  className={`text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${stat.valueClass}`}
                >
                  {stat.value}
                </span>
                <span className="text-xs text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                  {stat.sub}
                </span>
              </div>
            </button>
          );
        }

        return (
          <div key={stat.label} className="px-5 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
              {stat.label}
            </p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span
                className={`text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${stat.valueClass}`}
              >
                {stat.value}
              </span>
              <span className="text-xs text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                {stat.sub}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
