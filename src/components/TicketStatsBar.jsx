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
      detail: `${issues.length} total tracked`,
      icon: ClipboardList,
      valueClass: "text-zinc-900 dark:text-zinc-100",
    },
    {
      label: "Critical / SLA Urgent",
      value: criticalUrgent,
      detail: "Priority Critical or ≤ 2h SLA",
      icon: AlertTriangle,
      valueClass:
        criticalUrgent > 0
          ? "text-red-600 dark:text-red-400"
          : "text-zinc-900 dark:text-zinc-100",
    },
    {
      label: "Clustered Duplicates",
      value: clusteredCount,
      detail: `${groupedReports} grouped reports`,
      icon: Layers,
      valueClass: "text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "Resolved",
      value: resolvedCount,
      detail: "Closed & verified tickets",
      icon: CheckCircle2,
      valueClass: "text-emerald-600 dark:text-emerald-400",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map(({ label, value, detail, icon: Icon, valueClass }) => (
        <div
          key={label}
          className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {label}
            </span>
            <Icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p
            className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${valueClass}`}
          >
            {value}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {detail}
          </p>
        </div>
      ))}
    </div>
  );
}
