import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FileDown,
  Image as ImageIcon,
  ListChecks,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Sun,
  UserCog,
  X,
} from 'lucide-react';
import { useApp } from './context/AppContext';
import { generateCampusReport } from './utils/reportGenerator';
import TicketStatsBar from './components/TicketStatsBar';
import CampusHeatmap from './components/CampusHeatmap';
import DepartmentChart from './components/DepartmentChart';

const THEME_KEY = 'campusflow_theme';

const PRIORITY_BADGE = {
  Critical:
    'border-red-200 bg-red-50 text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-400',
  High:
    'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/70 dark:bg-orange-950/60 dark:text-orange-400',
  Medium:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-300',
  Low:
    'border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300',
};

function getSlaCountdown(slaDeadline, status) {
  if (status === 'resolved') return 'Resolved';
  if (!slaDeadline) return '—';
  const diffMs = new Date(slaDeadline).getTime() - Date.now();
  if (diffMs <= 0) return 'Breached';
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

function compressImage(file, maxWidth = 800, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const {
    role,
    tickets,
    bookings,
    rooms,
    campusBlocks,
    departments,
    escalationAuthorities,
    submitTicket,
    verifyTicket,
    resolveTicket,
    bookResource,
    toggleRole,
  } = useApp();

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const [activeTab, setActiveTab] = useState('report');

  // Report Issue form state
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [ticketBanner, setTicketBanner] = useState(null);
  const [photoModalUrl, setPhotoModalUrl] = useState(null);

  // Live Tickets search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedBlock, setSelectedBlock] = useState(null);
  const [selectedTicketId, setSelectedTicketId] = useState(null);

  // Book Resource form state
  const [room, setRoom] = useState(rooms?.[0]?.name || 'Vivekananda Auditorium');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [purpose, setPurpose] = useState('');
  const [bookingFeedback, setBookingFeedback] = useState(null);

  const departmentOptions = useMemo(() => {
    const set = new Set([...(departments || []), ...tickets.map((t) => t.department).filter(Boolean)]);
    return ['All', ...Array.from(set)];
  }, [departments, tickets]);

  const normalizedIssues = useMemo(
    () =>
      tickets.map((t) => ({
        ...t,
        status: t.status === 'resolved' ? 'Resolved' : 'Open',
        duplicateCount: t.reportCount ?? t.duplicateCount ?? 1,
      })),
    [tickets]
  );

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const blockName =
      typeof selectedBlock === 'string'
        ? selectedBlock.toLowerCase()
        : selectedBlock?.name?.toLowerCase() || '';

    return tickets.filter((t) => {
      const matchesSearch =
        !q ||
        String(t.title || '').toLowerCase().includes(q) ||
        String(t.location || '').toLowerCase().includes(q) ||
        String(t.id || '').toLowerCase().includes(q);
      const matchesDept = deptFilter === 'All' || t.department === deptFilter;
      const matchesPriority = priorityFilter === 'All' || t.priority === priorityFilter;
      const isResolved = t.status === 'resolved';
      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Open' && !isResolved) ||
        (statusFilter === 'Resolved' && isResolved);
      const matchesBlock =
        !blockName || String(t.location || '').toLowerCase().includes(blockName);
      return matchesSearch && matchesDept && matchesPriority && matchesStatus && matchesBlock;
    });
  }, [tickets, searchQuery, deptFilter, priorityFilter, statusFilter, selectedBlock]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    deptFilter !== 'All' ||
    priorityFilter !== 'All' ||
    statusFilter !== 'All' ||
    selectedBlock !== null;

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  const getEscalationAuthority = (ticket) => {
    if (!ticket) return 'Dean of Campus Operations';
    if (ticket.escalateTo) return ticket.escalateTo;
    const idx = Math.abs(
      String(ticket.department || '')
        .split('')
        .reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
    );
    return escalationAuthorities?.[idx % (escalationAuthorities?.length || 1)] || 'Dean of Campus Operations';
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 800, 0.7);
      setPhoto(compressed);
    } catch {
      setPhoto(null);
    }
    e.target.value = '';
  };

  const handleReportSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    const result = submitTicket({
      title: title.trim(),
      location: location.trim(),
      description: description.trim(),
      photo,
    });
    setTicketBanner(result);
    setTitle('');
    setLocation('');
    setDescription('');
    setPhoto(null);
  };

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    if (!room.trim() || !date || !startTime || !endTime) return;
    const res = bookResource({
      room: room.trim(),
      date,
      startTime,
      endTime,
      purpose: purpose.trim() || 'Scheduled Session',
    });
    setBookingFeedback(res);
    if (res.success) {
      setPurpose('');
    }
  };

  const handleApplySuggestedSlot = (slot) => {
    if (!slot) return;
    setDate(slot.date || date);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setBookingFeedback(null);
  };

  const tabs = [
    { id: 'report', label: 'Report Issue', icon: Plus },
    { id: 'tickets', label: `Live Tickets (${tickets.length})`, icon: ListChecks },
    { id: 'bookings', label: 'Book Resource', icon: Calendar },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-100">
      {/* Compact Top Bar */}
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              CampusFlow
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">Operations</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={toggleRole}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
            >
              <UserCog className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>{role === 'admin' ? 'Admin' : 'Student'}</span>
            </button>

            <button
              type="button"
              onClick={() => generateCampusReport(tickets, bookings)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {/* Underline Navigation Tabs */}
        <div className="mx-auto flex max-w-6xl gap-6 px-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-indigo-600 text-zinc-900 dark:border-indigo-500 dark:text-zinc-100'
                    : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* Tab 1: Report Issue */}
        {activeTab === 'report' && (
          <section className="mx-auto max-w-xl space-y-4">
            {ticketBanner?.ticket && (
              <div
                className={`rounded-lg border px-4 py-3 text-sm ${
                  ticketBanner.isDuplicate
                    ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {ticketBanner.isDuplicate ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <div className="space-y-0.5">
                    <p className="font-medium">
                      {ticketBanner.isDuplicate
                        ? `Duplicate clustered (${ticketBanner.ticket.reportCount}x reports)`
                        : 'Issue submitted & routed'}
                    </p>
                    <p className="text-xs opacity-80 tabular-nums">
                      {ticketBanner.ticket.department} · {ticketBanner.ticket.priority} · SLA{' '}
                      {getSlaCountdown(ticketBanner.ticket.slaDeadline, ticketBanner.ticket.status)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form
              onSubmit={handleReportSubmit}
              className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
            >
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">New Issue</h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Auto-routed by keyword rules with duplicate clustering.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Wi-Fi outage or Water supply issue"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-600"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Location *
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Kaveri Bhawan"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-600"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional details for routing and priority..."
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-600"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Photo Attachment (Optional)
                </label>
                {photo ? (
                  <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950">
                    <div className="flex items-center gap-3">
                      <img
                        src={photo}
                        alt="Issue preview"
                        className="h-12 w-12 rounded-md border border-zinc-200 object-cover dark:border-zinc-800"
                      />
                      <span className="text-xs text-zinc-600 dark:text-zinc-300">
                        Image attached (compressed)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPhoto(null)}
                      aria-label="Remove photo"
                      className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-500 transition-colors hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-3 text-xs text-zinc-500 transition-colors hover:border-zinc-400 hover:text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200">
                    <ImageIcon className="h-4 w-4 text-zinc-400 dark:text-zinc-500" />
                    <span>Upload photo (auto-compressed)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                <span>Submit Issue</span>
              </button>
            </form>
          </section>
        )}

        {/* Tab 2: Live Tickets (Stats + Heatmap + Department Chart + Filters + Table) */}
        {activeTab === 'tickets' && (
          <section className="space-y-6">
            <TicketStatsBar issues={normalizedIssues} />

            <div className="grid gap-6 lg:grid-cols-2">
              <CampusHeatmap
                blocks={campusBlocks}
                selectedBlock={selectedBlock}
                onSelectBlock={(block) =>
                  setSelectedBlock((prev) => (prev === block ? null : block))
                }
              />
              <DepartmentChart issues={normalizedIssues} />
            </div>

            <div className="space-y-3">
              {/* Search & Multi-Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900/70">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title, location, or ID..."
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder-zinc-400 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-600"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-700 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                  >
                    {departmentOptions.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept === 'All' ? 'All Departments' : dept}
                      </option>
                    ))}
                  </select>

                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-700 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                  >
                    {['All', 'Critical', 'High', 'Medium', 'Low'].map((p) => (
                      <option key={p} value={p}>
                        {p === 'All' ? 'All Priorities' : p}
                      </option>
                    ))}
                  </select>

                  <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
                    {['All', 'Open', 'Resolved'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStatusFilter(s)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          statusFilter === s
                            ? 'bg-indigo-600 text-white'
                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setDeptFilter('All');
                        setPriorityFilter('All');
                        setStatusFilter('All');
                        setSelectedBlock(null);
                      }}
                      className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                      <th className="px-4 py-3 font-medium">Issue</th>
                      <th className="px-4 py-3 font-medium">Department</th>
                      <th className="px-4 py-3 font-medium">Priority</th>
                      <th className="px-4 py-3 font-medium">SLA</th>
                      <th className="px-4 py-3 font-medium text-right">Reports</th>
                      <th className="px-4 py-3 font-medium text-right">Confirmed</th>
                      <th className="px-4 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
                    {filteredTickets.map((ticket) => {
                      const isResolved = ticket.status === 'resolved';
                      const badgeClass =
                        PRIORITY_BADGE[ticket.priority] || PRIORITY_BADGE.Low;

                      return (
                        <tr
                          key={ticket.id}
                          onClick={() => setSelectedTicketId(ticket.id)}
                          className="cursor-pointer transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                        >
                          <td className="px-4 py-3">
                            <div className="font-medium text-zinc-900 dark:text-zinc-100">
                              {ticket.title}
                            </div>
                            <div className="text-xs text-zinc-500 dark:text-zinc-400">
                              {ticket.id} · {ticket.location}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-300">
                            {ticket.department}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-lg border px-2 py-0.5 text-xs font-medium ${badgeClass}`}
                            >
                              {ticket.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-600 tabular-nums dark:text-zinc-300">
                            {getSlaCountdown(ticket.slaDeadline, ticket.status)}
                          </td>
                          <td className="px-4 py-3 text-right text-xs text-zinc-600 tabular-nums dark:text-zinc-300">
                            {ticket.reportCount || 1}x
                          </td>
                          <td className="px-4 py-3 text-right text-xs text-zinc-600 tabular-nums dark:text-zinc-300">
                            {ticket.verifications || 0}
                          </td>
                          <td
                            className="px-4 py-3 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-end gap-2">
                              {ticket.photo && (
                                <button
                                  type="button"
                                  onClick={() => setPhotoModalUrl(ticket.photo)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-700"
                                >
                                  <ImageIcon className="h-3.5 w-3.5 text-zinc-400" />
                                  <span>View Photo</span>
                                </button>
                              )}

                              {!isResolved && role === 'student' && (
                                <button
                                  type="button"
                                  onClick={() => verifyTicket(ticket.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-700"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                                  <span>Confirm Issue</span>
                                </button>
                              )}

                              {!isResolved && role === 'admin' && (
                                <button
                                  type="button"
                                  onClick={() => resolveTicket(ticket.id)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Mark Resolved</span>
                                </button>
                              )}

                              {isResolved && (
                                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Resolved
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredTickets.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-8 text-center text-xs text-zinc-500 dark:text-zinc-400"
                        >
                          No tickets match your current filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Tab 3: Book Resource */}
        {activeTab === 'bookings' && (
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <form
                onSubmit={handleBookingSubmit}
                className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
              >
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Book Room / Hall
                </h2>

                <div>
                  <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Room / Hall *
                  </label>
                  <select
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                  >
                    {(rooms || []).map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name} (Cap: {r.capacity})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-sm text-zinc-900 tabular-nums focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Start *
                    </label>
                    <input
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-sm text-zinc-900 tabular-nums focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      End *
                    </label>
                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-sm text-zinc-900 tabular-nums focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Purpose
                  </label>
                  <input
                    type="text"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="e.g., Robotics Sprint or Team Sync"
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-600"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Check & Book Slot</span>
                </button>
              </form>

              {bookingFeedback && (
                <div
                  className={`rounded-lg border px-4 py-3 text-sm ${
                    bookingFeedback.success
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200'
                  }`}
                >
                  {bookingFeedback.success ? (
                    <p className="tabular-nums">
                      Confirmed: {bookingFeedback.booking.room} ({bookingFeedback.booking.startTime}–
                      {bookingFeedback.booking.endTime})
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <p className="font-medium">
                        Conflict with {bookingFeedback.conflictingBooking?.purpose || 'existing booking'}.
                      </p>
                      {bookingFeedback.suggestedSlot && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950">
                          <span className="tabular-nums text-zinc-600 dark:text-zinc-300">
                            Next 1-hr slot:{' '}
                            <strong className="text-zinc-900 dark:text-zinc-100">
                              {bookingFeedback.suggestedSlot.startTime}–{bookingFeedback.suggestedSlot.endTime}
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleApplySuggestedSlot(bookingFeedback.suggestedSlot)}
                            className="rounded-lg bg-indigo-600 px-2.5 py-1 font-medium text-white hover:bg-indigo-500"
                          >
                            Apply
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
              <h3 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Current Bookings
              </h3>
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {b.room}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {b.purpose} · {b.bookedBy}
                      </p>
                    </div>
                    <div className="text-right text-xs text-zinc-600 tabular-nums dark:text-zinc-300">
                      <p>{b.date}</p>
                      <p className="text-zinc-400">
                        {b.startTime}–{b.endTime}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Ticket Detail Slide-Over Drawer */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/50"
          onClick={() => setSelectedTicketId(null)}
        >
          <aside
            className="flex h-full w-full max-w-md flex-col border-l border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-zinc-500 tabular-nums dark:text-zinc-400">
                  {selectedTicket.id}
                </span>
                <span
                  className={`rounded-lg border px-2 py-0.5 text-xs font-medium ${
                    selectedTicket.status === 'resolved'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-400'
                      : 'border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {selectedTicket.status === 'resolved' ? 'Resolved' : 'Open'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicketId(null)}
                aria-label="Close ticket drawer"
                className="rounded-lg border border-zinc-200 p-1 text-zinc-500 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto py-4">
              <div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {selectedTicket.title}
                </h3>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {selectedTicket.location}
                </p>
              </div>

              {selectedTicket.description && (
                <div>
                  <p className="mb-1 text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Description
                  </p>
                  <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {selectedTicket.description}
                  </p>
                </div>
              )}

              {selectedTicket.photo && (
                <div>
                  <p className="mb-1.5 text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Attached Photo
                  </p>
                  <img
                    src={selectedTicket.photo}
                    alt="Ticket attachment"
                    onClick={() => setPhotoModalUrl(selectedTicket.photo)}
                    className="max-h-52 w-full cursor-pointer rounded-lg border border-zinc-200 object-cover dark:border-zinc-800"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/70">
                <div>
                  <span className="block text-zinc-500 dark:text-zinc-400">Department</span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    {selectedTicket.department}
                  </span>
                </div>
                <div>
                  <span className="block text-zinc-500 dark:text-zinc-400">SLA Countdown</span>
                  <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                    {getSlaCountdown(selectedTicket.slaDeadline, selectedTicket.status)}
                  </span>
                </div>
                <div>
                  <span className="block text-zinc-500 dark:text-zinc-400">Clustered Reports</span>
                  <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                    {selectedTicket.reportCount || 1}x
                  </span>
                </div>
                <div>
                  <span className="block text-zinc-500 dark:text-zinc-400">Confirmations</span>
                  <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                    {selectedTicket.verifications || 0}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
                <p className="text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Escalation Path
                </p>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
                  If SLA breaches, escalates to{' '}
                  <strong className="text-zinc-900 dark:text-zinc-100">
                    {getEscalationAuthority(selectedTicket)}
                  </strong>
                  .
                </p>
              </div>
            </div>

            {selectedTicket.status !== 'resolved' && (
              <div className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
                {role === 'student' ? (
                  <button
                    type="button"
                    onClick={() => verifyTicket(selectedTicket.id)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                  >
                    <ShieldCheck className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                    <span>Confirm Issue</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => resolveTicket(selectedTicket.id)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Mark Resolved</span>
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Photo Lightbox Modal */}
      {photoModalUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPhotoModalUrl(null)}
        >
          <div
            className="relative max-w-2xl rounded-lg border border-zinc-800 bg-zinc-900 p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPhotoModalUrl(null)}
              aria-label="Close photo preview"
              className="absolute right-2 top-2 rounded-lg border border-zinc-700 bg-zinc-950 p-1.5 text-zinc-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={photoModalUrl}
              alt="Ticket attachment"
              className="max-h-[80vh] rounded-md object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
