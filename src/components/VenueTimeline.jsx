const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

function toMinutes(timeStr) {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) return null;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export default function VenueTimeline({ room, date, bookings = [] }) {
  const dayBookings = bookings.filter(
    (b) =>
      b.room === room &&
      b.date === date &&
      b.approvalStatus !== 'Rejected'
  );

  return (
    <div className="rounded-2xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 p-4 backdrop-blur-md dark:border-white/[0.09] dark:bg-[#2B231F]/84">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
            8 AM – 9 PM Availability · {room}
          </p>
          <p className="font-mono-tech text-[11px] text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
            {date}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#73685E] dark:text-[#C2B2A5]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#72B0AB]" />
            Approved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#C99B4E]" />
            Pending
          </span>
        </div>
      </div>

      <div className="grid grid-cols-13 gap-1">
        {HOURS.map((hour) => {
          const slotStart = hour * 60;
          const slotEnd = (hour + 1) * 60;
          const match = dayBookings.find((b) => {
            const s = toMinutes(b.startTime);
            const e = toMinutes(b.endTime);
            return s !== null && e !== null && slotStart < e && slotEnd > s;
          });

          const isApproved = match?.approvalStatus === 'Approved';
          const isPending = match?.approvalStatus === 'Pending';

          return (
            <div key={hour} className="flex flex-col items-center gap-1">
              <div
                title={
                  match
                    ? `${match.approvalStatus}: ${match.bookedBy} (${match.startTime}–${match.endTime})`
                    : `${hour}:00 Available`
                }
                className={`h-6 w-full rounded-md border transition-colors ${
                  isApproved
                    ? 'border-[#72B0AB] bg-[#72B0AB]/35'
                    : isPending
                    ? 'border-[#C99B4E] bg-[#C99B4E]/35'
                    : 'border-black/[0.06] bg-[#F6EDE0]/50 dark:border-white/[0.07] dark:bg-[#1E1916]/60'
                }`}
              />
              <span className="font-mono-tech text-[9px] text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                {hour > 12 ? `${hour - 12}p` : hour === 12 ? '12p' : `${hour}a`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
