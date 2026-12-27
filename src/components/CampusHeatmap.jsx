import { useState } from "react";

const BLUEPRINT_ZONES = [
  { name: "Academic Block B", x: 24, y: 24, w: 150, h: 72 },
  { name: "Vikramshila Complex", x: 196, y: 24, w: 170, h: 72 },
  { name: "Central Auditorium", x: 388, y: 24, w: 148, h: 72 },
  { name: "Mechanical Wing", x: 24, y: 120, w: 150, h: 68 },
  { name: "Maitreyi Bhawan", x: 196, y: 120, w: 110, h: 68 },
  { name: "Chanakya Bhawan", x: 320, y: 120, w: 110, h: 68 },
  { name: "Central Mess", x: 444, y: 120, w: 92, h: 68 },
];

const STATUS_META = {
  healthy: {
    label: "Healthy",
    fill: "fill-[#72B0AB]/18 hover:fill-[#72B0AB]/28",
    stroke: "stroke-[#72B0AB]",
    dot: "bg-[#72B0AB]",
  },
  warning: {
    label: "Active",
    fill: "fill-[#C99B4E]/18 hover:fill-[#C99B4E]/28",
    stroke: "stroke-[#C99B4E]",
    dot: "bg-[#C99B4E]",
  },
  critical: {
    label: "Critical",
    fill: "fill-[#B95248]/18 hover:fill-[#B95248]/28",
    stroke: "stroke-[#B95248] dark:stroke-[#E07A70]",
    dot: "bg-[#B95248] dark:bg-[#E07A70]",
  },
};

export default function CampusHeatmap({
  blocks = [],
  issues,
  selectedBlock = null,
  onSelectBlock,
}) {
  const [hoveredZone, setHoveredZone] = useState(null);

  const getZoneTelemetry = (zoneName) => {
    const matchedBlock = blocks.find(
      (b) => String(b.name || "").toLowerCase() === zoneName.toLowerCase()
    );
    const liveOpen = Array.isArray(issues)
      ? issues.filter(
          (i) =>
            String(i.status).toLowerCase() !== "resolved" &&
            String(i.location || "").toLowerCase().includes(zoneName.toLowerCase())
        ).length
      : matchedBlock?.openTickets ?? matchedBlock?.openIssues ?? 0;

    const hasCritical =
      Array.isArray(issues) &&
      issues.some(
        (i) =>
          String(i.status).toLowerCase() !== "resolved" &&
          String(i.location || "").toLowerCase().includes(zoneName.toLowerCase()) &&
          (i.priority === "Critical" || (i.slaHours ?? 24) <= 2)
      );

    const status = hasCritical
      ? "critical"
      : matchedBlock?.status || (liveOpen > 0 ? "warning" : "healthy");

    return { liveOpen, status };
  };

  return (
    <section className="rounded-3xl border border-black/[0.07] bg-[#FFFCF8] p-5 dark:border-white/[0.08] dark:bg-[#2F2723]">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-[#2E2925] dark:text-[#F5ECE2]">
            Architectural Campus Site Plan
          </h2>
          <p className="text-xs text-[#73685E] dark:text-[#C2B2A5]">
            Click any building footprint to filter Live Tickets
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[#73685E] dark:text-[#C2B2A5]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#72B0AB]" />
            Healthy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#C99B4E]" />
            Active
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#B95248] dark:bg-[#E07A70]" />
            Critical
          </span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-black/[0.07] bg-[#F6EDE0]/55 p-3 dark:border-white/[0.08] dark:bg-[#231D1A]">
        <svg viewBox="0 0 560 212" className="h-auto w-full select-none">
          {/* Subtle architectural site grid */}
          <line x1="12" y1="108" x2="548" y2="108" stroke="currentColor" strokeDasharray="3 3" className="text-black/[0.1] dark:text-white/[0.1]" />
          <line x1="185" y1="12" x2="185" y2="200" stroke="currentColor" strokeDasharray="3 3" className="text-black/[0.1] dark:text-white/[0.1]" />

          {BLUEPRINT_ZONES.map((zone) => {
            const { liveOpen, status } = getZoneTelemetry(zone.name);
            const meta = STATUS_META[status] || STATUS_META.healthy;
            const isSelected =
              selectedBlock &&
              (selectedBlock === zone.name || selectedBlock?.name === zone.name);

            return (
              <g
                key={zone.name}
                onClick={() => onSelectBlock?.(zone.name)}
                onMouseEnter={() => setHoveredZone({ name: zone.name, liveOpen, label: meta.label })}
                onMouseLeave={() => setHoveredZone(null)}
                className="cursor-pointer transition-all duration-150"
              >
                <rect
                  x={zone.x}
                  y={zone.y}
                  width={zone.w}
                  height={zone.h}
                  rx="8"
                  strokeWidth={isSelected ? "2" : "1.25"}
                  className={`${meta.fill} ${meta.stroke}`}
                />
                <text
                  x={zone.x + 10}
                  y={zone.y + 24}
                  className="fill-[#2E2925] text-[10px] font-semibold dark:fill-[#F5ECE2]"
                >
                  {zone.name}
                </text>
                <text
                  x={zone.x + 10}
                  y={zone.y + 44}
                  className="font-mono-tech fill-[#73685E] text-[10px] tabular-nums dark:fill-[#C2B2A5]"
                >
                  {liveOpen} open · {meta.label}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredZone && (
          <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-black/[0.07] bg-[#FFFCF8] px-3 py-1.5 text-xs shadow-sm dark:border-white/[0.08] dark:bg-[#2F2723]">
            <span className="font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
              {hoveredZone.name}
            </span>
            <span className="font-mono-tech ml-2 text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
              {hoveredZone.liveOpen} open ({hoveredZone.label})
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
