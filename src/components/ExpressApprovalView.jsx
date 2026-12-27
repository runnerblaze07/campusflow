import { useState } from 'react';
import { CheckCircle2, FileDown, Layers, Lock, XCircle } from 'lucide-react';
import { generateAllotmentSlip } from '../lib/allotmentSlip';

export default function ExpressApprovalView({
  booking,
  token,
  intent,
  onDecide,
  onExit,
}) {
  const [remark, setRemark] = useState('');

  const isValidToken =
    Boolean(booking) && Boolean(token) && booking.approvalToken === token;
  const isAlreadyDecided =
    booking?.approvalStatus === 'Approved' ||
    booking?.approvalStatus === 'Rejected';

  return (
    <div className="fluted-glass-hero relative flex min-h-screen items-center justify-center px-4 py-12 text-[#2E2925] antialiased dark:text-[#F5ECE2]">
      <div className="paper-grain pointer-events-none fixed inset-0 z-10 opacity-[0.025]" />

      <div className="relative z-20 w-full max-w-lg rounded-3xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/92 p-7 shadow-xl backdrop-blur-md dark:border-white/[0.09] dark:bg-[#2B231F]/92">
        <div className="mb-5 flex items-center justify-between border-b border-black/[0.07] pb-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2F6662] text-[#FAF6EF] dark:bg-[#72B0AB] dark:text-[#161616]">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2F6662] dark:text-[#72B0AB]">
                Express Faculty Approval
              </p>
              <p className="text-xs text-[#73685E] dark:text-[#C2B2A5]">
                CampusFlow Venue Authorization
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="text-xs font-medium text-[#73685E] hover:text-[#2E2925] dark:text-[#C2B2A5] dark:hover:text-[#F5ECE2]"
          >
            Open Dashboard
          </button>
        </div>

        {!isValidToken ? (
          <div className="py-8 text-center">
            <p className="text-sm font-semibold text-[#B95248] dark:text-[#E07A70]">
              Invalid or expired approval link.
            </p>
            <p className="mt-1 text-xs text-[#73685E] dark:text-[#C2B2A5]">
              This booking request could not be verified with the provided token.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-black/[0.07] bg-[#F6EDE0]/60 p-4 text-xs dark:border-white/[0.08] dark:bg-[#231D1A]">
              <div>
                <span className="block text-[#73685E] dark:text-[#C2B2A5]">Club / Society</span>
                <span className="font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                  {booking.bookedBy}
                </span>
              </div>
              <div>
                <span className="block text-[#73685E] dark:text-[#C2B2A5]">Venue</span>
                <span className="font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                  {booking.room}
                </span>
              </div>
              <div>
                <span className="block text-[#73685E] dark:text-[#C2B2A5]">Branch</span>
                <span className="font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                  {booking.branch || 'Student Affairs'}
                </span>
              </div>
              <div>
                <span className="block text-[#73685E] dark:text-[#C2B2A5]">Date & Time</span>
                <span className="font-mono-tech font-semibold text-[#2E2925] tabular-nums dark:text-[#F5ECE2]">
                  {booking.date} · {booking.startTime}–{booking.endTime}
                </span>
              </div>
              <div className="col-span-2">
                <span className="block text-[#73685E] dark:text-[#C2B2A5]">Purpose</span>
                <span className="font-medium text-[#2E2925] dark:text-[#F5ECE2]">
                  {booking.purpose}
                </span>
              </div>
            </div>

            {isAlreadyDecided ? (
              <div className="space-y-4 rounded-2xl border border-black/[0.07] bg-[#F6EDE0]/60 p-4 dark:border-white/[0.08] dark:bg-[#231D1A]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#73685E] dark:text-[#C2B2A5]">
                    <Lock className="h-3.5 w-3.5" />
                    Decision Already Recorded
                  </span>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                      booking.approvalStatus === 'Approved'
                        ? 'bg-[#72B0AB]/25 text-[#2F6662] dark:text-[#72B0AB]'
                        : 'bg-[#B95248]/15 text-[#B95248] dark:text-[#E07A70]'
                    }`}
                  >
                    {booking.approvalStatus}
                  </span>
                </div>

                {booking.facultyRemark && (
                  <p className="text-xs text-[#73685E] dark:text-[#C2B2A5]">
                    Remark: {booking.facultyRemark}
                  </p>
                )}

                {booking.approvalStatus === 'Approved' && (
                  <button
                    type="button"
                    onClick={() => generateAllotmentSlip(booking)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2F6662] px-4 py-2.5 text-sm font-semibold text-[#FAF6EF] transition-opacity hover:opacity-90 dark:bg-[#72B0AB] dark:text-[#161616]"
                  >
                    <FileDown className="h-4 w-4" />
                    <span>Download Official Allotment Slip (PDF)</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
                    Faculty Remark (Optional)
                  </label>
                  <input
                    type="text"
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                    placeholder="e.g., Ensure audio equipment is powered off after event"
                    className="w-full rounded-xl border border-black/[0.08] bg-[#F6EDE0]/50 px-3.5 py-2 text-sm text-[#2E2925] placeholder-[#73685E]/70 focus:border-[#72B0AB] focus:outline-none dark:border-white/[0.08] dark:bg-[#231D1A] dark:text-[#F5ECE2] dark:placeholder-[#C2B2A5]/60"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onDecide?.(booking.id, token, 'Approved', remark)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 ${
                      intent === 'reject'
                        ? 'border border-[#2F6662] text-[#2F6662] dark:border-[#72B0AB] dark:text-[#72B0AB]'
                        : 'bg-[#2F6662] text-[#FAF6EF] dark:bg-[#72B0AB] dark:text-[#161616]'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Approve Venue</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDecide?.(booking.id, token, 'Rejected', remark)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 ${
                      intent === 'reject'
                        ? 'bg-[#B95248] text-white'
                        : 'border border-[#B95248]/60 text-[#B95248] dark:text-[#E07A70]'
                    }`}
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Reject Request</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
