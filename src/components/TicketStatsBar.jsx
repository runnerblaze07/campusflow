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
      valueClass: "text-[#2A231E] dark:text-[#F4E6D8]",
    },
    {
      label: "Critical (≤2h SLA)",
      value: criticalUrgent,
      sub: "Immediate attention",
      valueClass:
        criticalUrgent > 0
          ? "text-red-700 dark:text-red-300"
          : "text-[#2A231E] dark:text-[#F4E6D8]",
    },
    {
      label: "Clustered",
      value: clusteredCount,
      sub: "Duplicate groups",
      valueClass: "text-[#3F7A75] dark:text-[#72B0AB]",
    },
    {
      label: "Resolved",
      value: resolvedCount,
      sub: "Completed",
      valueClass: "text-[#2A231E] dark:text-[#F4E6D8]",
    },
  ];

  return (
    <div className="grid grid-cols-2 divide-y divide-[#DFC9A8] rounded-2xl border border-[#DFC9A8] bg-[#FAF5EC] lg:grid-cols-4 lg:divide-x lg:divide-y-0 dark:divide-[#44362E] dark:border-[#44362E] dark:bg-[#302621]">
      {stats.map((stat) => (
        <div key={stat.label} className="px-5 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#6E6054] dark:text-[#B9A495]">
            {stat.label}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${stat.valueClass}`}
            >
              {stat.value}
            </span>
            <span className="text-xs text-[#6E6054] tabular-nums dark:text-[#B9A495]">
              {stat.sub}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
