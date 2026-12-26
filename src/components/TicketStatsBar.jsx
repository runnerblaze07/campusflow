export default function TicketStatsBar({ issues = [] }) {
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
      valueClass: "text-[#161616] dark:text-white",
    },
    {
      label: "Critical (≤2h SLA)",
      value: criticalUrgent,
      sub: "Immediate attention",
      valueClass:
        criticalUrgent > 0
          ? "text-red-600 dark:text-red-400"
          : "text-[#161616] dark:text-white",
    },
    {
      label: "Clustered",
      value: clusteredCount,
      sub: "Duplicate groups",
      valueClass: "text-[#4D8B86] dark:text-[#72B0AB]",
    },
    {
      label: "Resolved",
      value: resolvedCount,
      sub: "Completed",
      valueClass: "text-[#161616] dark:text-white",
    },
  ];

  return (
    <div className="grid grid-cols-2 divide-y divide-[#EEDBBF] rounded-2xl border border-[#EEDBBF] bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0 dark:divide-[#35302B] dark:border-[#35302B] dark:bg-[#262320]">
      {stats.map((stat) => (
        <div key={stat.label} className="px-5 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            {stat.label}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${stat.valueClass}`}
            >
              {stat.value}
            </span>
            <span className="text-xs text-neutral-400 tabular-nums dark:text-neutral-500">
              {stat.sub}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
