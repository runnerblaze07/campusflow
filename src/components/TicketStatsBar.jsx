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
  const resolutionPct =
    issues.length > 0 ? Math.round((resolvedCount / issues.length) * 100) : 0;
  const ringCircumference = 2 * Math.PI * 11;
  const ringOffset = ringCircumference * (1 - resolutionPct / 100);

  return (
    <div className="grid grid-cols-2 divide-y divide-[#261F1B]/[0.08] overflow-hidden rounded-2xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 backdrop-blur-md lg:grid-cols-4 lg:divide-x lg:divide-y-0 dark:divide-white/[0.09] dark:border-white/[0.09] dark:bg-[#2B231F]/84">
      {/* 1. Open Tickets + Sparkline */}
      <div className="px-5 py-3.5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
            Open Tickets
          </p>
          <svg
            viewBox="0 0 48 16"
            className="h-4 w-12 text-[#72B0AB]"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M2 12 C10 12, 12 6, 20 8 C28 10, 32 3, 46 4"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span className="font-mono-tech text-2xl font-semibold tracking-tight text-[#2E2925] tabular-nums sm:text-3xl dark:text-[#F5ECE2]">
            {openTickets}
          </span>
          <span className="font-mono-tech text-xs text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
            {issues.length} total
          </span>
        </div>
      </div>

      {/* 2. Critical (≤2h SLA) + Terracotta Pulse Dot */}
      <button
        type="button"
        onClick={() => onToggleCritical?.()}
        className={`px-5 py-3.5 text-left transition-colors duration-150 ${
          criticalOnly
            ? "bg-[#72B0AB]/15 ring-1 ring-inset ring-[#72B0AB]"
            : "hover:bg-[#F6EDE0]/60 dark:hover:bg-[#3A302B]/60"
        }`}
      >
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
            Critical (≤2h SLA)
          </p>
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            {criticalUrgent > 0 && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#B95248] opacity-60" />
            )}
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#B95248] dark:bg-[#E07A70]" />
          </span>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span
            className={`font-mono-tech text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${
              criticalUrgent > 0
                ? "text-[#B95248] dark:text-[#E07A70]"
                : "text-[#2E2925] dark:text-[#F5ECE2]"
            }`}
          >
            {criticalUrgent}
          </span>
          <span className="text-xs text-[#73685E] dark:text-[#C2B2A5]">
            {criticalOnly ? "Filtered" : "Click to filter"}
          </span>
        </div>
      </button>

      {/* 3. Clustered + Stacked Cluster Nodes */}
      <div className="px-5 py-3.5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
            Clustered
          </p>
          <svg
            viewBox="0 0 24 16"
            className="h-4 w-6 text-[#72B0AB]"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle cx="7" cy="8" r="3" opacity="0.45" />
            <circle cx="12" cy="8" r="3" opacity="0.7" />
            <circle cx="17" cy="8" r="3" />
          </svg>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span className="font-mono-tech text-2xl font-semibold tracking-tight text-[#3F7A75] tabular-nums sm:text-3xl dark:text-[#72B0AB]">
            {clusteredCount}
          </span>
          <span className="text-xs text-[#73685E] dark:text-[#C2B2A5]">
            Duplicate groups
          </span>
        </div>
      </div>

      {/* 4. Resolved + Circular Progress Ring */}
      <div className="px-5 py-3.5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
            Resolved
          </p>
          <svg viewBox="0 0 28 28" className="h-6 w-6 -rotate-90" aria-hidden="true">
            <circle
              cx="14"
              cy="14"
              r="11"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="text-black/[0.08] dark:text-white/[0.1]"
            />
            <circle
              cx="14"
              cy="14"
              r="11"
              fill="none"
              stroke="#72B0AB"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
            />
          </svg>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span className="font-mono-tech text-2xl font-semibold tracking-tight text-[#2E2925] tabular-nums sm:text-3xl dark:text-[#F5ECE2]">
            {resolvedCount}
          </span>
          <span className="font-mono-tech text-xs text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
            {resolutionPct}% rate
          </span>
        </div>
      </div>
    </div>
  );
}
