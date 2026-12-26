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
    <section className="rounded-3xl border border-[#382C26] bg-[#241C18] p-5 text-[#F4E6D8] dark:border-[#3A2E28] dark:bg-[#221A16]">
      <div className="mb-4">
        <h2 className="text-sm font-semibold tracking-tight text-[#F4E6D8]">
          Open by Department
        </h2>
        <p className="text-xs text-[#B9A495]">Live workload distribution</p>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#B9A495]">
          No open tickets
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map(({ department, count }, idx) => {
            const widthPercent = maxCount > 0 ? Math.max((count / maxCount) * 100, 8) : 0;
            const barColor = idx % 2 === 0 ? "bg-[#72B0AB]" : "bg-[#E6CFAF]";

            return (
              <div key={department} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-[#F4E6D8]/90">
                    {department}
                  </span>
                  <span className="font-semibold text-[#E6CFAF] tabular-nums">
                    {count}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#362B25]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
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
