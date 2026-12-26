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
    <section className="rounded-3xl border border-[#2C2A27] bg-[#1A1918] p-5 text-white">
      <div className="mb-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#72B0AB] text-[#161616]">
            <BarChart3 className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-white">
              Open by Department
            </h2>
            <p className="text-xs text-neutral-400">Live workload distribution</p>
          </div>
        </div>
        <span className="rounded-full bg-[#FFEDD1] px-2.5 py-0.5 text-[11px] font-semibold text-[#161616] tabular-nums">
          {rows.length} active
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-neutral-400">
          No open tickets
        </p>
      ) : (
        <div className="space-y-3.5">
          {rows.map(({ department, count }, idx) => {
            const widthPercent = maxCount > 0 ? Math.max((count / maxCount) * 100, 8) : 0;
            const barColor = idx % 2 === 0 ? "bg-[#72B0AB]" : "bg-[#FFEDD1]";

            return (
              <div key={department} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-neutral-200">
                    {department}
                  </span>
                  <span className="font-semibold text-[#FFEDD1] tabular-nums">
                    {count}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#2A2825]">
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
