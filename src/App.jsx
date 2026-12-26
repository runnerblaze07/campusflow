import { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FileDown,
  Image as ImageIcon,
  ListChecks,
  Plus,
  ShieldCheck,
  UserCog,
  X,
} from 'lucide-react';
import { useApp } from './context/AppContext';
import { generateCampusReport } from './utils/reportGenerator';
import TicketStatsBar from './components/TicketStatsBar';
import CampusHeatmap from './components/CampusHeatmap';

const PRIORITY_BADGE = {
  Critical: 'border-red-900/70 bg-red-950/60 text-red-400',
  High: 'border-orange-900/70 bg-orange-950/60 text-orange-400',
  Medium: 'border-amber-900/70 bg-amber-950/60 text-amber-300',
  Low: 'border-zinc-700 bg-zinc-800/80 text-zinc-300',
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
  const [photo, setPhoto] = useState(null);
  const [ticketBanner, setTicketBanner] = useState(null);
  const [photoModalUrl, setPhotoModalUrl] = useState(null);

  // Book Resource form state
  const [room, setRoom] = useState(rooms?.[0]?.name || 'Vivekananda Auditorium');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [purpose, setPurpose] = useState('');
  const [bookingFeedback, setBookingFeedback] = useState(null);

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
    <div className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
      {/* Compact Top Bar */}
      <header className="border-b border-zinc-800 bg-zinc-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tracking-tight text-zinc-100">
              CampusFlow
            </span>
            <span className="text-zinc-700">/</span>
            <span className="text-xs text-zinc-400">Operations</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleRole}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <UserCog className="h-3.5 w-3.5 text-zinc-400" />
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
                    ? 'border-indigo-500 text-zinc-100'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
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
                    ? 'border-amber-900/70 bg-amber-950/40 text-amber-200'
                    : 'border-emerald-900/70 bg-emerald-950/40 text-emerald-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {ticketBanner.isDuplicate ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  <div className="space-y-0.5">
                    <p className="font-medium">
                      {ticketBanner.isDuplicate
                        ? `Duplicate clustered (${ticketBanner.ticket.reportCount}x reports)`
                        : 'Issue submitted & routed'}
                    </p>
                    <p className="text-xs text-zinc-300 tabular-nums">
                      {ticketBanner.ticket.department} · {ticketBanner.ticket.priority} · SLA{' '}
                      {getSlaCountdown(ticketBanner.ticket.slaDeadline, ticketBanner.ticket.status)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form
              onSubmit={handleReportSubmit}
              className="space-y-4 rounded-lg border border-zinc-800 bg-zinc-900/70 p-5"
            >
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">New Issue</h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Auto-routed by keyword rules with duplicate clustering.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-400">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Wi-Fi outage or Water supply issue"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-400">
                  Location *
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Kaveri Bhawan"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-400">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional details for routing and priority..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-400">
                  Photo Attachment (Optional)
                </label>
                {photo ? (
                  <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={photo}
                        alt="Issue preview"
                        className="h-12 w-12 rounded-md border border-zinc-800 object-cover"
                      />
                      <span className="text-xs text-zinc-300">Image attached (compressed)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPhoto(null)}
                      aria-label="Remove photo"
                      className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-800 bg-zinc-950 px-3 py-3 text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-200">
                    <ImageIcon className="h-4 w-4 text-zinc-500" />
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

        {/* Tab 2: Live Tickets (Stats + Heatmap + Structured Table) */}
        {activeTab === 'tickets' && (
          <section className="space-y-6">
            <TicketStatsBar
              issues={tickets.map((t) => ({
                ...t,
                status: t.status === 'resolved' ? 'Resolved' : 'Open',
                duplicateCount: t.reportCount ?? t.duplicateCount ?? 1,
              }))}
            />

            <CampusHeatmap blocks={campusBlocks} />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-100">Live Tickets</h2>
                <span className="text-xs text-zinc-400">
                  Role: <span className="text-zinc-200">{role}</span>
                </span>
              </div>

            <div className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900/70">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-400">
                    <th className="px-4 py-3 font-medium">Issue</th>
                    <th className="px-4 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">Priority</th>
                    <th className="px-4 py-3 font-medium">SLA</th>
                    <th className="px-4 py-3 font-medium text-right">Reports</th>
                    <th className="px-4 py-3 font-medium text-right">Confirmed</th>
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {tickets.map((ticket) => {
                    const isResolved = ticket.status === 'resolved';
                    const badgeClass =
                      PRIORITY_BADGE[ticket.priority] || PRIORITY_BADGE.Low;

                    return (
                      <tr
                        key={ticket.id}
                        className="transition-colors hover:bg-zinc-800/40"
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-zinc-100">{ticket.title}</div>
                          <div className="text-xs text-zinc-400">{ticket.location}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-300">
                          {ticket.department}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-lg border px-2 py-0.5 text-xs font-medium ${badgeClass}`}
                          >
                            {ticket.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-300 tabular-nums">
                          {getSlaCountdown(ticket.slaDeadline, ticket.status)}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-zinc-300 tabular-nums">
                          {ticket.reportCount || 1}x
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-zinc-300 tabular-nums">
                          {ticket.verifications || 0}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {ticket.photo && (
                              <button
                                type="button"
                                onClick={() => setPhotoModalUrl(ticket.photo)}
                                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-zinc-700"
                              >
                                <ImageIcon className="h-3.5 w-3.5 text-zinc-400" />
                                <span>View Photo</span>
                              </button>
                            )}

                            {!isResolved && role === 'student' && (
                              <button
                                type="button"
                                onClick={() => verifyTicket(ticket.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-zinc-700"
                              >
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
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
                              <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Resolved
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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
                className="space-y-4 rounded-lg border border-zinc-800 bg-zinc-900/70 p-5"
              >
                <h2 className="text-sm font-semibold text-zinc-100">Book Room / Hall</h2>

                <div>
                  <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-400">
                    Room / Hall *
                  </label>
                  <select
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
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
                    <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-400">
                      Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 tabular-nums focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-400">
                      Start *
                    </label>
                    <input
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 tabular-nums focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-400">
                      End *
                    </label>
                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 tabular-nums focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-400">
                    Purpose
                  </label>
                  <input
                    type="text"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="e.g., Robotics Sprint or Team Sync"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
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
                      ? 'border-emerald-900/70 bg-emerald-950/40 text-emerald-200'
                      : 'border-red-900/70 bg-red-950/40 text-red-200'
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
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs">
                          <span className="tabular-nums text-zinc-300">
                            Next 1-hr slot:{' '}
                            <strong className="text-zinc-100">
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

            <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-5">
              <h3 className="mb-3 text-sm font-semibold text-zinc-100">Current Bookings</h3>
              <div className="divide-y divide-zinc-800/80">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-100">{b.room}</p>
                      <p className="text-xs text-zinc-400">
                        {b.purpose} · {b.bookedBy}
                      </p>
                    </div>
                    <div className="text-right text-xs text-zinc-300 tabular-nums">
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
