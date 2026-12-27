import { useEffect } from 'react';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';

const PRIORITY_DOT = {
  Critical: 'bg-[#B95248] dark:bg-[#E07A70]',
  High: 'bg-[#C99B4E]',
  Medium: 'bg-[#72B0AB]',
  Low: 'bg-[#73685E] dark:bg-[#C2B2A5]',
};

export default function TicketDrawer({
  ticket,
  role,
  getSlaCountdown,
  getEscalationAuthority,
  onClose,
  onVerify,
  onResolve,
  onOpenPhoto,
}) {
  useEffect(() => {
    if (!ticket) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ticket, onClose]);

  if (!ticket) return null;

  const isResolved = ticket.status === 'resolved';
  const slaText = getSlaCountdown(ticket.slaDeadline, ticket.status);
  const isBreached = slaText === 'Breached';
  const dotClass = PRIORITY_DOT[ticket.priority] || PRIORITY_DOT.Low;

  const timeline = [
    {
      label: 'Reported',
      detail: `${ticket.reportedBy || 'Campus User'} · ${new Date(
        ticket.createdAt || Date.now()
      ).toLocaleString()}`,
      done: true,
    },
    {
      label: 'Peer Confirmations',
      detail: `${ticket.verifications || 0} confirmed · ${ticket.reportCount || 1}x clustered`,
      done: (ticket.verifications || 0) > 0 || (ticket.reportCount || 1) > 1,
    },
    ...((ticket.reportCount || 1) >= 5
      ? [
          {
            label: 'Auto-Escalated',
            detail: 'Priority bumped via duplicate threshold (≥5 reports)',
            done: true,
          },
        ]
      : []),
    {
      label: 'Resolved',
      detail: isResolved
        ? ticket.resolvedAt
          ? new Date(ticket.resolvedAt).toLocaleString()
          : 'Completed'
        : 'Pending resolution',
      done: isResolved,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-black/[0.07] bg-[#FFFCF8] p-6 shadow-xl dark:border-white/[0.08] dark:bg-[#2B2420]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black/[0.07] pb-3.5 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
              {ticket.id}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isResolved
                  ? 'bg-[#72B0AB]/20 text-[#3F7A75] dark:text-[#72B0AB]'
                  : 'bg-[#F6EDE0] text-[#2E2925] dark:bg-[#3F352F] dark:text-[#F5ECE2]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isResolved ? 'bg-[#72B0AB]' : 'bg-[#C99B4E]'
                }`}
              />
              {isResolved ? 'Resolved' : 'Open'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.07] px-2.5 py-0.5 text-xs font-medium text-[#2E2925] dark:border-white/[0.08] dark:text-[#F5ECE2]">
              <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
              {ticket.priority}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket drawer"
            className="rounded-lg border border-black/[0.07] p-1.5 text-[#73685E] transition-colors hover:text-[#2E2925] dark:border-white/[0.08] dark:text-[#C2B2A5] dark:hover:text-[#F5ECE2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto py-4">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-[#2E2925] dark:text-[#F5ECE2]">
              {ticket.title}
            </h3>
            <p className="mt-1 text-xs text-[#73685E] dark:text-[#C2B2A5]">
              {ticket.location}
            </p>
          </div>

          {ticket.description && (
            <div>
              <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
                Description
              </p>
              <p className="text-sm leading-relaxed text-[#2E2925]/90 dark:text-[#F5ECE2]/90">
                {ticket.description}
              </p>
            </div>
          )}

          {ticket.photo && (
            <div>
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
                Attached Photo
              </p>
              <img
                src={ticket.photo}
                alt="Ticket attachment"
                onClick={() => onOpenPhoto?.(ticket.photo)}
                className="max-h-48 w-full cursor-pointer rounded-xl border border-black/[0.07] object-cover dark:border-white/[0.08]"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-black/[0.07] bg-[#F6EDE0]/60 p-3.5 text-xs dark:border-white/[0.08] dark:bg-[#352C27]">
            <div>
              <span className="block text-[#73685E] dark:text-[#C2B2A5]">Department</span>
              <span className="font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                {ticket.department}
              </span>
            </div>
            <div>
              <span className="block text-[#73685E] dark:text-[#C2B2A5]">SLA Countdown</span>
              <span
                className={`font-semibold tabular-nums ${
                  isBreached
                    ? 'text-[#B95248] dark:text-[#E07A70]'
                    : 'text-[#2E2925] dark:text-[#F5ECE2]'
                }`}
              >
                {slaText}
              </span>
            </div>
            <div>
              <span className="block text-[#73685E] dark:text-[#C2B2A5]">Clustered Reports</span>
              <span className="font-semibold text-[#2E2925] tabular-nums dark:text-[#F5ECE2]">
                {ticket.reportCount || 1}x
              </span>
            </div>
            <div>
              <span className="block text-[#73685E] dark:text-[#C2B2A5]">Confirmations</span>
              <span className="font-semibold text-[#2E2925] tabular-nums dark:text-[#F5ECE2]">
                {ticket.verifications || 0}
              </span>
            </div>
          </div>

          {/* Audit Timeline */}
          <div>
            <p className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
              Audit Timeline
            </p>
            <div className="space-y-3 border-l border-black/[0.1] pl-3.5 dark:border-white/[0.1]">
              {timeline.map((step) => (
                <div key={step.label} className="relative">
                  <span
                    className={`absolute -left-[19px] top-1.5 h-2 w-2 rounded-full ${
                      step.done ? 'bg-[#72B0AB]' : 'bg-[#DFC9A8] dark:bg-[#52463F]'
                    }`}
                  />
                  <p className="text-xs font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                    {step.label}
                  </p>
                  <p className="text-[11px] text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-black/[0.07] bg-[#F6EDE0]/60 p-3.5 dark:border-white/[0.08] dark:bg-[#352C27]">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
              Escalation Path
            </p>
            <p className="mt-1 text-xs text-[#73685E] dark:text-[#C2B2A5]">
              If SLA breaches, escalates to{' '}
              <strong className="text-[#2E2925] dark:text-[#F5ECE2]">
                {getEscalationAuthority(ticket)}
              </strong>
              .
            </p>
          </div>
        </div>

        {!isResolved && (
          <div className="border-t border-black/[0.07] pt-3.5 dark:border-white/[0.08]">
            {role !== 'faculty_admin' ? (
              <button
                type="button"
                onClick={() => onVerify?.(ticket.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#72B0AB]/50 px-4 py-2.5 text-sm font-semibold text-[#3F7A75] transition-colors hover:bg-[#72B0AB]/15 dark:text-[#72B0AB]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Confirm Issue</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onResolve?.(ticket.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#72B0AB] px-4 py-2.5 text-sm font-semibold text-[#161616] transition-opacity hover:opacity-90"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Resolve</span>
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
