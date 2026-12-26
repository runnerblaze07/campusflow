import { BarChart3 } from "lucide-react";

export default function DepartmentChart({ issues = [] }) {
  const countsByDepartment = issues.reduce((acc, issue) => {
    if (issue.status === "Resolved") return acc;
    const dept = issue.department || "Unassigned";
    acc[dept] = (acc[dept] || 0) + 1;
    return acc;
  }, {});

  const rows = Object.entries(countsByDepartment)
    .map(([department, count]) => ({ department, count }))
    .sort((a, b) => b.count - a.count || a.department.localeCompare(b.department));

  const maxCount = rows.length > 0 ? rows[0].count : 0;

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
      <div className="mb-4 flex items-center gap-2">
        <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Open Tickets by Department
        </h2>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          No open tickets
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map(({ department, count }) => {
            const widthPercent = maxCount > 0 ? (count / maxCount) * 100 : 0;

            return (
              <div key={department} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-zinc-700 dark:text-zinc-300">
                    {department}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                    {count}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all dark:bg-indigo-400"
                    style={{ width: `${widthPercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
