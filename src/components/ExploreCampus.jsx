import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Heart,
  Layers,
  MapPin,
  Moon,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';

const CLUB_CATEGORIES = ['All', 'Technical', 'Cultural', 'Sports', 'Social', 'Media'];

const MAJOR_VENUES = [
  { name: 'Vivekananda Auditorium', capacity: 500, branch: 'Central Auditorium' },
  { name: 'Kalam Hall 1', capacity: 200, branch: 'Central Auditorium' },
  { name: 'Kalam Hall 2', capacity: 150, branch: 'CSE & IT' },
  { name: 'Gurukul Seminar Room', capacity: 60, branch: 'Student Affairs' },
];

export default function ExploreCampus({
  bookings = [],
  clubs = [],
  theme,
  onToggleTheme,
  onToggleRsvp,
  onBackToPortal,
  isAuthenticated,
}) {
  const [clubCategory, setClubCategory] = useState('All');
  const [clubSearch, setClubSearch] = useState('');
  const [rsvpedIds, setRsvpedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('campusflow_rsvps') || '[]');
    } catch {
      return [];
    }
  });

  const publicEvents = useMemo(
    () =>
      bookings.filter(
        (b) =>
          (b.approvalStatus ?? b.approval_status) === 'Approved' &&
          Boolean(b.isPublicEvent ?? b.is_public_event)
      ),
    [bookings]
  );

  const filteredClubs = useMemo(() => {
    const q = clubSearch.trim().toLowerCase();
    return clubs.filter((club) => {
      const catMatch = clubCategory === 'All' || club.category === clubCategory;
      const searchMatch =
        !q ||
        String(club.name || '').toLowerCase().includes(q) ||
        String(club.tagline || '').toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [clubs, clubCategory, clubSearch]);

  const handleRsvp = (bookingId) => {
    const added = onToggleRsvp?.(bookingId);
    setRsvpedIds((prev) =>
      added ? [...prev, bookingId] : prev.filter((id) => id !== bookingId)
    );
  };

  return (
    <div className="relative isolate min-h-screen bg-[#F6EDE0] text-[#2E2925] antialiased dark:bg-[#1E1916] dark:text-[#F5ECE2]">
      <div className="workspace-crystal-bg fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="crystal-ambient" />
        <div className="crystal-ribs" />
      </div>
      <div className="paper-grain pointer-events-none fixed inset-0 z-0 opacity-[0.025]" />

      {/* Clean Editorial Top Bar (No Internal Sidebar) */}
      <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2F6662] text-[#FAF6EF] dark:bg-[#72B0AB] dark:text-[#161616]">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <span className="text-sm font-semibold tracking-tight">CampusFlow</span>
            <span className="ml-2 rounded-full bg-[#72B0AB]/20 px-2 py-0.5 text-[10px] font-semibold text-[#2F6662] dark:text-[#72B0AB]">
              Explore
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="inline-flex items-center justify-center rounded-full border border-black/[0.08] bg-[#FAF6EF] p-2 text-[#73685E] transition-colors hover:border-[#72B0AB] dark:border-white/[0.1] dark:bg-[#2F2723] dark:text-[#C2B2A5]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6662] px-4 py-2 text-xs font-semibold text-[#FAF6EF] transition-opacity hover:opacity-90 dark:bg-[#72B0AB] dark:text-[#161616]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isAuthenticated ? 'Back to Portal' : 'Sign In'}</span>
          </button>
        </div>
      </header>

      <main className="relative z-20 mx-auto max-w-6xl space-y-12 px-5 pb-16 pt-6">
        {/* Section A — Editorial Hero & Live Campus Pulse Strip */}
        <section className="space-y-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#2F6662]/25 bg-[#FAF6EF]/90 px-3.5 py-1 text-xs font-medium text-[#2F6662] dark:border-[#72B0AB]/30 dark:bg-[#2F2723] dark:text-[#72B0AB]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Public Campus Showcase</span>
          </div>

          <h1 className="font-serif-display text-4xl leading-[1.08] tracking-tight sm:text-6xl">
            Inside Campus,{' '}
            <span className="italic text-[#2F6662] dark:text-[#72B0AB]">
              verified and alive.
            </span>
          </h1>

          <div className="mx-auto grid max-w-2xl grid-cols-3 divide-x divide-[#261F1B]/[0.08] rounded-2xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 py-3.5 backdrop-blur-md dark:divide-white/[0.09] dark:border-white/[0.09] dark:bg-[#2B231F]/84">
            <div className="px-3">
              <p className="font-mono-tech text-xl font-semibold tabular-nums sm:text-2xl">
                {clubs.length}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
                Verified Clubs
              </p>
            </div>
            <div className="px-3">
              <p className="font-mono-tech text-xl font-semibold text-[#2F6662] tabular-nums sm:text-2xl dark:text-[#72B0AB]">
                {publicEvents.length}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
                Upcoming Events
              </p>
            </div>
            <div className="px-3">
              <p className="font-mono-tech text-xl font-semibold tabular-nums sm:text-2xl">
                {MAJOR_VENUES.length}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
                Active Venues
              </p>
            </div>
          </div>
        </section>

        {/* Section B — Live Upcoming Campus Events */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-2xl tracking-tight sm:text-3xl">
              Upcoming Verified Events
            </h2>
            <span className="font-mono-tech text-xs text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
              {publicEvents.length} scheduled
            </span>
          </div>

          {publicEvents.length === 0 ? (
            <div className="rounded-3xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 p-8 text-center text-sm text-[#73685E] backdrop-blur-md dark:border-white/[0.09] dark:bg-[#2B231F]/84 dark:text-[#C2B2A5]">
              No upcoming public events scheduled yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {publicEvents.map((ev) => {
                const isRsvped = rsvpedIds.includes(ev.id);
                return (
                  <div
                    key={ev.id}
                    className="flex flex-col justify-between rounded-3xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 p-5 backdrop-blur-md dark:border-white/[0.09] dark:bg-[#2B231F]/84"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#72B0AB]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#2F6662] dark:text-[#72B0AB]">
                          Verified Venue Event
                        </span>
                        <span className="font-mono-tech text-xs text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                          {ev.date} · {ev.startTime}–{ev.endTime}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold">{ev.bookedBy}</h3>
                      <p className="inline-flex items-center gap-1.5 text-xs text-[#73685E] dark:text-[#C2B2A5]">
                        <MapPin className="h-3.5 w-3.5 text-[#72B0AB]" />
                        {ev.room} · {ev.branch || 'Campus'}
                      </p>
                      <p className="text-sm leading-relaxed text-[#2E2925]/90 dark:text-[#F5ECE2]/90">
                        {ev.eventSummary || ev.purpose}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-end border-t border-black/[0.06] pt-3 dark:border-white/[0.07]">
                      <button
                        type="button"
                        onClick={() => handleRsvp(ev.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          isRsvped
                            ? 'bg-[#2F6662] text-[#FAF6EF] dark:bg-[#72B0AB] dark:text-[#161616]'
                            : 'border border-[#72B0AB]/50 text-[#2F6662] hover:bg-[#72B0AB]/15 dark:text-[#72B0AB]'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${isRsvped ? 'fill-current' : ''}`} />
                        <span className="font-mono-tech tabular-nums">
                          Interested · {ev.rsvpCount || 0}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section C — Verified Club & Society Directory */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif-display text-2xl tracking-tight sm:text-3xl">
              Verified Club Directory
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2 h-3.5 w-3.5 text-[#73685E]" />
                <input
                  type="text"
                  value={clubSearch}
                  onChange={(e) => setClubSearch(e.target.value)}
                  placeholder="Search clubs..."
                  className="rounded-full border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 py-1.5 pl-8 pr-3 text-xs focus:border-[#72B0AB] focus:outline-none dark:border-white/[0.09] dark:bg-[#2B231F]/84"
                />
              </div>

              <div className="inline-flex flex-wrap gap-1 rounded-full border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 p-0.5 dark:border-white/[0.09] dark:bg-[#2B231F]/84">
                {CLUB_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setClubCategory(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      clubCategory === cat
                        ? 'bg-[#72B0AB] font-semibold text-[#161616]'
                        : 'text-[#73685E] hover:text-[#2E2925] dark:text-[#C2B2A5] dark:hover:text-[#F5ECE2]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredClubs.map((club) => (
              <div
                key={club.id}
                className="flex flex-col justify-between rounded-3xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 p-5 backdrop-blur-md dark:border-white/[0.09] dark:bg-[#2B231F]/84"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-black/[0.07] px-2.5 py-0.5 text-[11px] font-medium text-[#73685E] dark:border-white/[0.08] dark:text-[#C2B2A5]">
                      {club.category}
                    </span>
                    {club.recruiting && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2F6662] dark:text-[#72B0AB]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#72B0AB]" />
                        Recruiting Now
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-semibold">{club.name}</h3>
                  <p className="text-xs font-medium text-[#2F6662] dark:text-[#72B0AB]">
                    {club.tagline}
                  </p>
                  <p className="text-xs leading-relaxed text-[#73685E] dark:text-[#C2B2A5]">
                    {club.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-black/[0.06] pt-3 text-xs dark:border-white/[0.07]">
                  <span className="font-mono-tech text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                    {club.memberCount ?? club.member_count ?? 0} members · Est.{' '}
                    {club.foundedYear ?? club.founded_year ?? 2020}
                  </span>
                  <a
                    href={club.instagramUrl || club.instagram_url || 'https://instagram.com'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] px-2.5 py-1 text-[11px] font-medium hover:border-[#72B0AB] dark:border-white/[0.1]"
                  >
                    <span>Instagram</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section D — Campus Venues Explorer */}
        <section className="space-y-4">
          <h2 className="font-serif-display text-2xl tracking-tight sm:text-3xl">
            Campus Venues Explorer
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MAJOR_VENUES.map((v) => {
              const eventCount = publicEvents.filter((e) => e.room === v.name).length;
              return (
                <div
                  key={v.name}
                  className="rounded-2xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 p-4 backdrop-blur-md dark:border-white/[0.09] dark:bg-[#2B231F]/84"
                >
                  <p className="text-sm font-semibold">{v.name}</p>
                  <p className="mt-0.5 text-xs text-[#73685E] dark:text-[#C2B2A5]">
                    {v.branch}
                  </p>
                  <div className="mt-3 flex items-center justify-between font-mono-tech text-xs tabular-nums">
                    <span className="text-[#73685E] dark:text-[#C2B2A5]">
                      Cap: {v.capacity}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#2F6662] dark:text-[#72B0AB]">
                      <Calendar className="h-3 w-3" />
                      {eventCount} events
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
