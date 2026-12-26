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
    <section className="rounded-3xl border border-[#2C2A27] bg-[#1A1918] p-5 text-white">
      <div className="mb-4">
        <h2 className="text-sm font-semibold tracking-tight text-white">
          Open by Department
        </h2>
        <p className="text-xs text-neutral-400">Live workload distribution</p>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-neutral-400">
          No open tickets
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map(({ department, count }, idx) => {
            const widthPercent = maxCount > 0 ? Math.max((count / maxCount) * 100, 8) : 0;
            const barColor = idx % 2 === 0 ? "bg-[#72B0AB]" : "bg-[#FFEDD1]";

            return (
              <div key={department} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-neutral-200">
                    {department}
                  </span>
                  <span className="font-semibold text-[#FFEDD1] tabular-nums">
                    {count}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#2A2825]">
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
