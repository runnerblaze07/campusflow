import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  FileDown,
  Flame,
  ListChecks,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCog,
} from 'lucide-react';
import { useApp } from './context/AppContext';
import { generateCampusReport } from './utils/reportGenerator';

const PRIORITY_STYLES = {
  Critical: 'bg-red-500/15 text-red-400 border-red-500/30',
  High: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  Medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Low: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
};

function getSlaCountdown(slaDeadline, status) {
  if (status === 'resolved') return 'Resolved';
  if (!slaDeadline) return 'No SLA';
  const diffMs = new Date(slaDeadline).getTime() - Date.now();
  if (diffMs <= 0) return 'SLA Breached';
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hours}h ${mins}m left`;
}

function getUserBadge(xp) {
  if (xp >= 200) return 'Campus Guardian';
  if (xp >= 120) return 'Gold Scout';
  if (xp >= 60) return 'Silver Helper';
  return 'Bronze Reporter';
}

export default function App() {
  const {
    role,
    tickets,
    bookings,
    leaderboard,
    currentUser,
    submitTicket,
    verifyTicket,
    resolveTicket,
    bookResource,
    toggleRole,
  } = useApp();

  const [activeTab, setActiveTab] = useState('report');

  // Report Issue form state
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [ticketBanner, setTicketBanner] = useState(null);

  // Book Resource form state
  const [room, setRoom] = useState('Robotics Lab 101');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [purpose, setPurpose] = useState('');
  const [bookingFeedback, setBookingFeedback] = useState(null);

  const sortedLeaderboard = useMemo(
    () => [...leaderboard].sort((a, b) => (b.xp ?? 0) - (a.xp ?? 0)),
    [leaderboard]
  );

  const handleReportSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    const result = submitTicket({
      title: title.trim(),
      location: location.trim(),
      description: description.trim(),
    });
    setTicketBanner(result);
    setTitle('');
    setLocation('');
    setDescription('');
  };

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    if (!room.trim() || !date || !startTime || !endTime) return;
    const res = bookResource({
      room: room.trim(),
      date,
      startTime,
      endTime,
      purpose: purpose.trim() || 'Study Session',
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
    { id: 'report', label: 'Report Issue', icon: PlusCircle },
    { id: 'tickets', label: `Live Tickets (${tickets.length})`, icon: ListChecks },
    { id: 'bookings', label: 'Book Resource', icon: Calendar },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-900/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">CampusFlow</h1>
              <p className="text-xs text-slate-400">Smart Campus Operations</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-300">
              <Award className="h-4 w-4 text-amber-400" />
              <span>{currentUser.xp} XP</span>
              <span className="text-slate-500">•</span>
              <span className="text-amber-300">{getUserBadge(currentUser.xp)}</span>
            </div>

            <button
              type="button"
              onClick={toggleRole}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700"
            >
              <UserCog className="h-4 w-4 text-sky-400" />
              <span>Role: {role === 'admin' ? 'Admin' : 'Student'}</span>
            </button>

            <button
              type="button"
              onClick={() => generateCampusReport(tickets, bookings, leaderboard)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              <FileDown className="h-4 w-4" />
              <span>Export PDF Report</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* Tabs */}
        <nav className="mb-6 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tab 1: Report Issue */}
        {activeTab === 'report' && (
          <section className="mx-auto max-w-2xl space-y-5">
            {ticketBanner?.ticket && (
              <div
                className={`rounded-xl border p-4 ${
                  ticketBanner.isDuplicate
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  {ticketBanner.isDuplicate ? (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  )}
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold">
                      {ticketBanner.isDuplicate
                        ? `Duplicate Clustered! Merged into existing ticket (${ticketBanner.ticket.reportCount}x reports) • +25 XP earned`
                        : 'Issue Submitted & Auto-Routed! • +25 XP earned'}
                    </p>
                    <p className="text-xs opacity-90">
                      Department: <strong>{ticketBanner.ticket.department}</strong> | Priority:{' '}
                      <strong>{ticketBanner.ticket.priority}</strong> | SLA:{' '}
                      <strong>{getSlaCountdown(ticketBanner.ticket.slaDeadline, ticketBanner.ticket.status)}</strong>
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form
              onSubmit={handleReportSubmit}
              className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-lg"
            >
              <div>
                <h2 className="text-lg font-semibold text-white">Report a Campus Issue</h2>
                <p className="text-xs text-slate-400">
                  Our rule engine auto-assigns department, priority, SLA, and clusters duplicates.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Issue Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Wi-Fi router down or Water pipe leak"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Location *
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Hostel H3 - 2nd Floor"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide details to help route and prioritize..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Submit Issue (+25 XP)</span>
              </button>
            </form>
          </section>
        )}

        {/* Tab 2: Live Tickets */}
        {activeTab === 'tickets' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Live Campus Tickets</h2>
              <span className="text-xs text-slate-400">
                Viewing as <strong className="text-slate-200">{role}</strong>
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {tickets.map((ticket) => {
                const isResolved = ticket.status === 'resolved';
                const priorityClass =
                  PRIORITY_STYLES[ticket.priority] || PRIORITY_STYLES.Low;

                return (
                  <div
                    key={ticket.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900 p-5 shadow"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-sky-300">
                          {ticket.department}
                        </span>
                        <div className="flex items-center gap-2">
                          {ticket.reportCount > 1 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2.5 py-0.5 text-xs font-medium text-purple-300">
                              <Flame className="h-3.5 w-3.5" />
                              {ticket.reportCount}x reports
                            </span>
                          )}
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityClass}`}
                          >
                            {ticket.priority}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-base font-semibold text-white">{ticket.title}</h3>
                      {ticket.description && (
                        <p className="text-xs text-slate-400">{ticket.description}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-500" />
                          {ticket.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-500" />
                          {getSlaCountdown(ticket.slaDeadline, ticket.status)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                      <span className="text-xs text-slate-400">
                        Verifications: <strong className="text-slate-200">{ticket.verifications || 0}</strong>
                      </span>

                      <div className="flex items-center gap-2">
                        {!isResolved && role === 'student' && (
                          <button
                            type="button"
                            onClick={() => verifyTicket(ticket.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Verify (+15 XP)</span>
                          </button>
                        )}

                        {!isResolved && role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => resolveTicket(ticket.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Mark Resolved</span>
                          </button>
                        )}

                        {isResolved && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Resolved
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Tab 3: Book Resource */}
        {activeTab === 'bookings' && (
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <form
                onSubmit={handleBookingSubmit}
                className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-lg"
              >
                <h2 className="text-lg font-semibold text-white">Book a Room or Lab</h2>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Room / Lab *
                  </label>
                  <input
                    type="text"
                    required
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Start *
                    </label>
                    <input
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      End *
                    </label>
                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Purpose
                  </label>
                  <input
                    type="text"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="e.g., Robotics Sprint or Team Sync"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Check & Book Slot</span>
                </button>
              </form>

              {bookingFeedback && (
                <div
                  className={`rounded-xl border p-4 text-sm ${
                    bookingFeedback.success
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/40 bg-red-500/10 text-red-200'
                  }`}
                >
                  {bookingFeedback.success ? (
                    <p className="font-medium">
                      Booking confirmed for {bookingFeedback.booking.room} ({bookingFeedback.booking.startTime} - {bookingFeedback.booking.endTime}).
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <p className="font-semibold">
                        Time slot conflict detected with {bookingFeedback.conflictingBooking?.purpose || 'an existing booking'}!
                      </p>
                      {bookingFeedback.suggestedSlot && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/60 p-2.5 text-xs">
                          <span>
                            Suggested next 1-hr slot:{' '}
                            <strong>
                              {bookingFeedback.suggestedSlot.startTime} - {bookingFeedback.suggestedSlot.endTime}
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleApplySuggestedSlot(bookingFeedback.suggestedSlot)}
                            className="rounded bg-indigo-600 px-2.5 py-1 font-medium text-white hover:bg-indigo-500"
                          >
                            Use Suggested Slot
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h3 className="text-base font-semibold text-white">Current Bookings</h3>
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">{b.room}</p>
                      <p className="text-xs text-slate-400">
                        {b.purpose} • Booked by {b.bookedBy}
                      </p>
                    </div>
                    <div className="text-right text-xs text-sky-300">
                      <p className="font-semibold">{b.date}</p>
                      <p>
                        {b.startTime} - {b.endTime}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Tab 4: Leaderboard */}
        {activeTab === 'leaderboard' && (
          <section className="mx-auto max-w-3xl rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                Hostel & Student Efficiency Leaderboard
              </h2>
              <Trophy className="h-5 w-5 text-amber-400" />
            </div>

            <div className="space-y-3">
              {sortedLeaderboard.map((entry, idx) => (
                <div
                  key={entry.id || entry.name}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                        idx === 0
                          ? 'bg-amber-500/20 text-amber-300'
                          : idx === 1
                          ? 'bg-slate-400/20 text-slate-200'
                          : 'bg-orange-500/20 text-orange-300'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{entry.name}</p>
                      <p className="text-xs text-slate-400">{entry.hostel || 'Campus'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <span className="text-slate-400">
                      Resolved: <strong className="text-emerald-400">{entry.resolvedCount ?? 0}</strong>
                    </span>
                    <span className="rounded-full bg-indigo-500/15 px-3 py-1 font-semibold text-indigo-300">
                      {entry.xp ?? 0} XP
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
