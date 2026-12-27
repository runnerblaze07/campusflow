import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  ClipboardCheck,
  ListChecks,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react';

export default function CommandPalette({
  isOpen,
  onClose,
  tickets = [],
  role,
  theme,
  onToggleTheme,
  onSelectTab,
  onSelectTicket,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const matchingTickets = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tickets.slice(0, 4);
    return tickets
      .filter(
        (t) =>
          String(t.title || '').toLowerCase().includes(q) ||
          String(t.location || '').toLowerCase().includes(q) ||
          String(t.id || '').toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [tickets, query]);

  if (!isOpen) return null;

  const actions = [
    { id: 'report', label: 'Report Issue', icon: Plus, run: () => onSelectTab('report') },
    { id: 'tickets', label: 'Live Tickets', icon: ListChecks, run: () => onSelectTab('tickets') },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, run: () => onSelectTab('analytics') },
    { id: 'bookings', label: 'Book Resource', icon: Calendar, run: () => onSelectTab('bookings') },
    ...(role === 'faculty_admin'
      ? [{ id: 'approvals', label: 'Approvals', icon: ClipboardCheck, run: () => onSelectTab('approvals') }]
      : []),
    {
      id: 'theme',
      label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
      icon: theme === 'dark' ? Sun : Moon,
      run: () => onToggleTheme(),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-20 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-black/[0.07] bg-[#FFFCF8] shadow-2xl dark:border-white/[0.08] dark:bg-[#302621]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-black/[0.07] px-4 py-3 dark:border-white/[0.08]">
          <Search className="h-4 w-4 text-[#73685E] dark:text-[#C2B2A5]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tickets or jump to a view..."
            className="w-full bg-transparent text-sm text-[#2E2925] placeholder-[#73685E] focus:outline-none dark:text-[#F5ECE2] dark:placeholder-[#C2B2A5]"
          />
          <kbd className="rounded border border-black/[0.07] px-1.5 py-0.5 text-[10px] font-medium text-[#73685E] dark:border-white/[0.08] dark:text-[#C2B2A5]">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
            Quick Actions
          </p>
          <div className="space-y-0.5">
            {actions.map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => {
                    act.run();
                    onClose();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#2E2925] transition-colors hover:bg-[#F6EDE0] dark:text-[#F5ECE2] dark:hover:bg-[#3F352F]"
                >
                  <Icon className="h-3.5 w-3.5 text-[#72B0AB]" />
                  <span>{act.label}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-2 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
            Tickets
          </p>
          <div className="space-y-0.5">
            {matchingTickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onSelectTab('tickets');
                  onSelectTicket(t.id);
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-[#F6EDE0] dark:hover:bg-[#3F352F]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#2E2925] dark:text-[#F5ECE2]">
                    {t.title}
                  </p>
                  <p className="truncate text-[11px] text-[#73685E] dark:text-[#C2B2A5]">
                    {t.id} · {t.location}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-[#73685E] dark:text-[#C2B2A5]">
                  {t.status === 'resolved' ? 'Resolved' : t.priority}
                </span>
              </button>
            ))}
            {matchingTickets.length === 0 && (
              <p className="px-2.5 py-3 text-center text-xs text-[#73685E] dark:text-[#C2B2A5]">
                No matching tickets
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
