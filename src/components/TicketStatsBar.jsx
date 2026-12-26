import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Layers,
} from "lucide-react";

export default function TicketStatsBar({ issues = [] }) {
  const openTickets = issues.filter((i) => i.status !== "Resolved").length;
  const criticalUrgent = issues.filter(
    (i) => i.status !== "Resolved" && (i.priority === "Critical" || i.slaHours <= 2)
  ).length;
  const clusteredIssues = issues.filter((i) => (i.duplicateCount ?? 1) > 1);
  const clusteredCount = clusteredIssues.length;
  const groupedReports = clusteredIssues.reduce(
    (sum, i) => sum + (i.duplicateCount ?? 1),
    0
  );
  const resolvedCount = issues.filter((i) => i.status === "Resolved").length;

  const stats = [
    {
      label: "Open Tickets",
      value: openTickets,
      badge: `${issues.length} total`,
      badgeClass: "bg-[#FFEDD1] text-[#161616]",
      icon: ClipboardList,
    },
    {
      label: "Critical / Urgent",
      value: criticalUrgent,
      badge: "≤ 2h SLA",
      badgeClass:
        criticalUrgent > 0
          ? "bg-red-500/20 text-red-700 dark:text-red-300"
          : "bg-[#72B0AB] text-[#161616]",
      icon: AlertTriangle,
    },
    {
      label: "Clustered",
      value: clusteredCount,
      badge: `${groupedReports} reports`,
      badgeClass: "bg-[#72B0AB] text-[#161616]",
      icon: Layers,
    },
    {
      label: "Resolved",
      value: resolvedCount,
      badge: "Completed",
      badgeClass: "bg-[#FFEDD1] text-[#161616]",
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="rounded-3xl border border-[#EEDBBF] bg-white p-4 transition-colors dark:border-[#35302B] dark:bg-[#262320]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                {stat.label}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF8EE] text-[#161616] dark:bg-[#1A1918] dark:text-[#FFEDD1]">
                <Icon className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-2.5 flex items-end justify-between gap-2">
              <span className="text-3xl font-semibold tracking-tight text-[#161616] tabular-nums sm:text-4xl dark:text-white">
                {stat.value}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${stat.badgeClass}`}
              >
                {stat.badge}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
