import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileDown,
  Image as ImageIcon,
  Layers,
  ListChecks,
  LogOut,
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
import DepartmentChart from './components/DepartmentChart';
import LoginPage from './components/LoginPage';
import Select from './components/ui/Select';
import TicketDrawer from './components/TicketDrawer';
import ToastContainer from './components/ui/Toast';
import VenueTimeline from './components/VenueTimeline';
import ExpressApprovalView from './components/ExpressApprovalView';
import ExploreCampus from './components/ExploreCampus';
import { classifyAndRoute } from './lib/automation';
import { buildApprovalUrl, buildMailtoHref, dispatchApprovalEmail } from './lib/emailApproval';
import { generateAllotmentSlip } from './lib/allotmentSlip';

const CampusHeatmap = lazy(() => import('./components/CampusHeatmap'));
const CommandPalette = lazy(() => import('./components/CommandPalette'));

const THEME_KEY = 'campusflow_theme';

const PRIORITY_BADGE = {
  Critical:
    'border-red-300/70 bg-red-500/10 text-red-800 dark:border-red-800/50 dark:bg-red-950/40 dark:text-red-300',
  High:
    'border-amber-400/50 bg-amber-500/10 text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300',
  Medium:
    'border-[#72B0AB]/40 bg-[#72B0AB]/15 text-[#2A231E] dark:text-[#72B0AB]',
  Low:
    'border-[#DFC9A8] bg-[#F0DEC3]/60 text-[#6E6054] dark:border-[#44362E] dark:bg-[#261E1A] dark:text-[#B9A495]',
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
    isAuthenticated,
    hasRealSession,
    role,
    tickets,
    bookings,
    clubs,
    rooms,
    campusBlocks,
    departments,
    escalationAuthorities,
    studentClubs,
    submitTicket,
    verifyTicket,
    resolveTicket,
    bookResource,
    updateBookingStatus,
    decideBookingByToken,
    toggleEventRsvp,
    setRole,
    login,
    logout,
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

  const [activeTab, setActiveTab] = useState('tickets');

  // Report Issue form state
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [issueCategory, setIssueCategory] = useState('Auto-detect');
  const [customIssueType, setCustomIssueType] = useState('');
  const [photo, setPhoto] = useState(null);
  const [ticketBanner, setTicketBanner] = useState(null);
  const [photoModalUrl, setPhotoModalUrl] = useState(null);

  // Command Palette & Toasts
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const addToast = (message) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Live Tickets search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedBlock, setSelectedBlock] = useState(null);
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [ticketView, setTicketView] = useState('table');
  const [selectedTicketId, setSelectedTicketId] = useState(null);

  // Analytics view state
  const [analyticsView, setAnalyticsView] = useState('All');

  // Faculty Admin branch scope
  const [adminBranch, setAdminBranch] = useState('All Branches');

  // Book Resource form state
  const [room, setRoom] = useState(rooms?.[0]?.name || 'Vivekananda Auditorium');
  const [clubName, setClubName] = useState(studentClubs?.[0] || 'Robotics & Automation Society');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [purpose, setPurpose] = useState('');
  const [facultyEmail, setFacultyEmail] = useState('faculty.ops@campus.edu');
  const [isPublicEvent, setIsPublicEvent] = useState(false);
  const [eventSummary, setEventSummary] = useState('');
  const [bookingFeedback, setBookingFeedback] = useState(null);

  // Public Explore Campus view (?view=explore)
  const [isExploreOpen, setIsExploreOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('view') === 'explore';
  });

  // Express Approval URL detection (?approve=<id>&token=<token>)
  const [expressParams, setExpressParams] = useState(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const approveId = params.get('approve');
    const token = params.get('token');
    const intent = params.get('intent');
    return approveId && token ? { approveId, token, intent } : null;
  });

  const normalizedIssues = useMemo(
    () =>
      tickets.map((t) => ({
        ...t,
        status: t.status === 'resolved' ? 'Resolved' : 'Open',
        duplicateCount: t.reportCount ?? t.duplicateCount ?? 1,
      })),
    [tickets]
  );

  const openTicketCount = useMemo(
    () => tickets.filter((t) => t.status !== 'resolved').length,
    [tickets]
  );

  const pendingBookings = useMemo(
    () => bookings.filter((b) => b.approvalStatus === 'Pending'),
    [bookings]
  );

  const decidedBookings = useMemo(
    () =>
      bookings.filter(
        (b) => b.approvalStatus === 'Approved' || b.approvalStatus === 'Rejected'
      ),
    [bookings]
  );

  useEffect(() => {
    if (activeTab === 'approvals' && role !== 'faculty_admin') {
      setActiveTab('tickets');
    }
  }, [activeTab, role]);

  const departmentOptions = useMemo(() => {
    const set = new Set([...(departments || []), ...tickets.map((t) => t.department).filter(Boolean)]);
    return ['All', ...Array.from(set)];
  }, [departments, tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const blockName =
      typeof selectedBlock === 'string'
        ? selectedBlock.toLowerCase()
        : selectedBlock?.name?.toLowerCase() || '';

    const filtered = tickets.filter((t) => {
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
      const matchesCritical =
        !criticalOnly || (!isResolved && (t.priority === 'Critical' || (t.slaHours ?? 24) <= 2));
      if (expressParams) {
    const targetBooking = bookings.find((b) => b.id === expressParams.approveId) || null;
    return (
      <ExpressApprovalView
        booking={targetBooking}
        token={expressParams.token}
        intent={expressParams.intent}
        onDecide={(id, tok, status, remark) => {
          decideBookingByToken(id, tok, status, remark);
          addToast(`Booking ${status}`);
        }}
        onExit={() => {
          window.history.replaceState({}, '', window.location.pathname);
          setExpressParams(null);
        }}
      />
    );
  }

  if (isExploreOpen) {
    return (
      <>
        <ExploreCampus
          bookings={bookings}
          clubs={clubs}
          theme={theme}
          isAuthenticated={isAuthenticated}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onToggleRsvp={(id) => {
            const added = toggleEventRsvp(id);
            addToast(added ? 'Added to Interested events' : 'Removed from Interested events');
            return added;
          }}
          onBackToPortal={() => {
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              window.history.replaceState({}, '', url.pathname + url.search);
            }
            setIsExploreOpen(false);
          }}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onLogin={login}
        onOpenExplore={() => setIsExploreOpen(true)}
      />
    );
  }

  return (
        matchesSearch &&
        matchesDept &&
        matchesPriority &&
        matchesStatus &&
        matchesBlock &&
        matchesCritical
      );
    });

    // Urgent-first sorting: open tickets sorted by earliest SLA deadline, resolved at bottom
    return [...filtered].sort((a, b) => {
      const aResolved = a.status === 'resolved' ? 1 : 0;
      const bResolved = b.status === 'resolved' ? 1 : 0;
      if (aResolved !== bResolved) return aResolved - bResolved;
      const aSla = a.slaDeadline ? new Date(a.slaDeadline).getTime() : Number.MAX_SAFE_INTEGER;
      const bSla = b.slaDeadline ? new Date(b.slaDeadline).getTime() : Number.MAX_SAFE_INTEGER;
      return aSla - bSla;
    });
  }, [tickets, searchQuery, deptFilter, priorityFilter, statusFilter, selectedBlock, criticalOnly]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    deptFilter !== 'All' ||
    priorityFilter !== 'All' ||
    statusFilter !== 'All' ||
    selectedBlock !== null ||
    criticalOnly;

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

  const autoRoutePreview = useMemo(() => {
    if (issueCategory === 'Other / Unlisted') return 'General Helpdesk';
    if (issueCategory !== 'Auto-detect') return issueCategory;
    return classifyAndRoute(title, description, location).department;
  }, [issueCategory, title, description, location]);

  const handleReportSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    const resolvedDept =
      issueCategory === 'Other / Unlisted'
        ? 'General Helpdesk'
        : issueCategory !== 'Auto-detect'
        ? issueCategory
        : undefined;
    const result = submitTicket({
      title:
        issueCategory === 'Other / Unlisted' && customIssueType.trim()
          ? `${customIssueType.trim()}: ${title.trim()}`
          : title.trim(),
      location: location.trim(),
      description: description.trim(),
      department: resolvedDept,
      photo,
    });
    setTicketBanner(result);
    addToast(
      result?.isDuplicate
        ? `Duplicate clustered (${result.ticket.reportCount}x reports)`
        : `Ticket ${result?.ticket?.id || ''} submitted`
    );
    setTitle('');
    setLocation('');
    setDescription('');
    setIssueCategory('Auto-detect');
    setCustomIssueType('');
    setPhoto(null);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!room.trim() || !date || !startTime || !endTime) return;
    const res = bookResource({
      room: room.trim(),
      date,
      startTime,
      endTime,
      purpose: purpose.trim() || 'Scheduled Session',
      bookedBy: role === 'club_admin' ? clubName : 'Faculty Request',
      facultyEmail: facultyEmail.trim() || 'faculty.ops@campus.edu',
      isPublicEvent,
      eventSummary: eventSummary.trim(),
    });
    setBookingFeedback(res);
    if (res.success) {
      setPurpose('');
      setIsPublicEvent(false);
      setEventSummary('');
      const emailRes = await dispatchApprovalEmail(res.booking);
      if (emailRes.sent) {
        addToast(`Approval email sent to ${res.booking.facultyEmail}`);
      } else {
        addToast('SMTP not configured — use Email App or Copy Link below');
      }
    }
  };

  const handleApplySuggestedSlot = (slot) => {
    if (!slot) return;
    setDate(slot.date || date);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setBookingFeedback(null);
  };

  const navItems = [
    { id: 'report', label: 'Report Issue', icon: Plus },
    { id: 'tickets', label: 'Live Tickets', icon: ListChecks, badge: openTicketCount },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'bookings', label: 'Book Resource', icon: Calendar },
    ...(role === 'faculty_admin'
      ? [
          {
            id: 'approvals',
            label: 'Approvals',
            icon: ClipboardCheck,
            badge: pendingBookings.length,
          },
        ]
      : []),
  ];

  const pageMeta = {
    report: {
      lead: 'Report an',
      accent: 'Issue',
      subtitle: 'Auto-routed by keyword rules with instant duplicate clustering.',
    },
    tickets: {
      lead: 'Operations',
      accent: 'Overview',
      subtitle: 'Live campus tickets prioritized by SLA urgency.',
    },
    analytics: {
      lead: 'Campus',
      accent: 'Analytics',
      subtitle: 'Block-level health and open workload by department.',
    },
    bookings: {
      lead: 'Resource',
      accent: 'Scheduling',
      subtitle: 'Reserve campus halls and labs with automatic conflict detection.',
    },
    approvals: {
      lead: 'Booking',
      accent: 'Approvals',
      subtitle: 'Review and action pending club room & venue requests.',
    },
  }[activeTab];

  if (expressParams) {
    const targetBooking = bookings.find((b) => b.id === expressParams.approveId) || null;
    return (
      <ExpressApprovalView
        booking={targetBooking}
        token={expressParams.token}
        intent={expressParams.intent}
        onDecide={(id, tok, status, remark) => {
          decideBookingByToken(id, tok, status, remark);
          addToast(`Booking ${status}`);
        }}
        onExit={() => {
          window.history.replaceState({}, '', window.location.pathname);
          setExpressParams(null);
        }}
      />
    );
  }

  if (isExploreOpen) {
    return (
      <>
        <ExploreCampus
          bookings={bookings}
          clubs={clubs}
          theme={theme}
          isAuthenticated={isAuthenticated}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onToggleRsvp={(id) => {
            const added = toggleEventRsvp(id);
            addToast(added ? 'Added to Interested events' : 'Removed from Interested events');
            return added;
          }}
          onBackToPortal={() => {
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              window.history.replaceState({}, '', url.pathname + url.search);
            }
            setIsExploreOpen(false);
          }}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onLogin={login}
        onOpenExplore={() => setIsExploreOpen(true)}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-[#2B2420] text-[#2E2925] antialiased dark:text-[#F5ECE2]">
      {/* Desktop Collapsible Instagram-Style Sidebar */}
      <aside className="group/sidebar sticky top-0 hidden h-screen w-[76px] shrink-0 flex-col justify-between overflow-hidden bg-[#2B2420] px-3 py-5 text-[#F5ECE2] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:w-56 md:flex">
        <div className="space-y-8">
          {/* Logo */}
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#72B0AB] text-[#161616]">
              <Layers className="h-5 w-5" />
            </div>
            <div className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
              <p className="text-base font-bold tracking-tight text-white">CampusFlow</p>
              <p className="text-[11px] text-neutral-400">Operations</p>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              if (expressParams) {
    const targetBooking = bookings.find((b) => b.id === expressParams.approveId) || null;
    return (
      <ExpressApprovalView
        booking={targetBooking}
        token={expressParams.token}
        intent={expressParams.intent}
        onDecide={(id, tok, status, remark) => {
          decideBookingByToken(id, tok, status, remark);
          addToast(`Booking ${status}`);
        }}
        onExit={() => {
          window.history.replaceState({}, '', window.location.pathname);
          setExpressParams(null);
        }}
      />
    );
  }

  if (isExploreOpen) {
    return (
      <>
        <ExploreCampus
          bookings={bookings}
          clubs={clubs}
          theme={theme}
          isAuthenticated={isAuthenticated}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onToggleRsvp={(id) => {
            const added = toggleEventRsvp(id);
            addToast(added ? 'Added to Interested events' : 'Removed from Interested events');
            return added;
          }}
          onBackToPortal={() => {
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              window.history.replaceState({}, '', url.pathname + url.search);
            }
            setIsExploreOpen(false);
          }}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onLogin={login}
        onOpenExplore={() => setIsExploreOpen(true)}
      />
    );
  }

  return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-full px-3 py-2.5 text-sm transition-colors ${
                    isActive
                      ? 'border border-[#72B0AB]/30 bg-[#72B0AB]/18 font-semibold text-[#72B0AB]'
                      : 'text-neutral-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                      {item.label}
                    </span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="ml-2 flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#72B0AB] px-1.5 text-[11px] font-bold text-[#161616] tabular-nums opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Card */}
        <div className="space-y-2 rounded-2xl bg-[#22201E] p-2">
          {!hasRealSession && (
            <div className="space-y-1">
              {[
                { id: 'student', label: 'Student' },
                { id: 'club_admin', label: 'Club Admin' },
                { id: 'faculty_admin', label: 'Faculty Admin' },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  title={`Switch to ${r.label}`}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    role === r.id
                      ? 'bg-[#FFEDD1] font-semibold text-[#161616]'
                      : 'text-neutral-300 hover:bg-white/10'
                  }`}
                >
                  <UserCog
                    className={`h-4 w-4 shrink-0 ${
                      role === r.id ? 'text-[#161616]' : 'text-[#72B0AB]'
                    }`}
                  />
                  <span className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                    {r.label}
                  </span>
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            title="Toggle theme"
            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium text-neutral-300 transition-colors hover:bg-white/10"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 shrink-0 text-[#FFEDD1]" />
            ) : (
              <Moon className="h-4 w-4 shrink-0 text-[#72B0AB]" />
            )}
            <span className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsExploreOpen(true)}
            title="Explore Campus"
            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium text-[#72B0AB] transition-colors hover:bg-white/10"
          >
            <Compass className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
              Explore Campus
            </span>
          </button>

          <button
            type="button"
            onClick={logout}
            title="Log out"
            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
              Log out
            </span>
          </button>
        </div>
      </aside>

      {/* Main Rounded Canvas */}
      <div className="relative isolate h-screen min-w-0 flex-1 overflow-hidden bg-[#F6EDE0] dark:bg-[#1E1916] md:rounded-l-[24px]">
        <div
          className="workspace-crystal-bg pointer-events-none absolute inset-0 z-0 overflow-hidden"
          aria-hidden="true"
        >
          <div className="crystal-ambient absolute -inset-[15%]" />
          <div className="crystal-ribs absolute inset-0" />
        </div>
        <div className="paper-grain pointer-events-none fixed inset-0 z-0 opacity-[0.025]" />
        <main className="relative z-10 h-full overflow-y-auto pb-20 md:pb-8">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
          {/* Top Header Bar Inside Canvas */}
          <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFEDD1] text-xs font-bold text-[#161616]">
                {role === 'faculty_admin' ? 'FA' : role === 'club_admin' ? 'CL' : 'SV'}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#161616] dark:text-white">
                  {role === 'faculty_admin'
                    ? 'Faculty Admin'
                    : role === 'club_admin'
                    ? 'Club Admin'
                    : 'Student View'}
                </span>
                <span className="rounded-full bg-[#72B0AB]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#161616] dark:bg-[#72B0AB] dark:text-[#161616]">
                  {role === 'faculty_admin'
                    ? 'Faculty'
                    : role === 'club_admin'
                    ? 'Club'
                    : 'Student'}
                </span>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-end gap-2.5 sm:flex-initial">
              <button
                type="button"
                onClick={() => setIsPaletteOpen(true)}
                className="inline-flex w-full max-w-xs items-center justify-between gap-3 rounded-full border border-black/[0.07] bg-[#FFFCF8] px-3.5 py-2 text-xs text-[#73685E] transition-colors hover:border-[#72B0AB] sm:w-64 dark:border-white/[0.08] dark:bg-[#3F352F] dark:text-[#C2B2A5]"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="h-3.5 w-3.5" />
                  <span>Search...</span>
                </span>
                <kbd className="rounded border border-black/[0.07] px-1.5 py-0.5 text-[10px] font-medium dark:border-white/[0.08]">
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => generateCampusReport(tickets, bookings)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#72B0AB] px-4 py-2 text-xs font-semibold text-[#161616] transition-opacity hover:opacity-90"
              >
                <FileDown className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export PDF</span>
              </button>
            </div>
          </header>

          {/* Page Heading */}
          <div className="mb-6">
            <h1 className="font-serif-display text-3xl tracking-tight text-[#2E2925] sm:text-4xl dark:text-[#F5ECE2]">
              {pageMeta.lead}{' '}
              <span className="italic text-[#2F6662] dark:text-[#72B0AB]">
                {pageMeta.accent}
              </span>
            </h1>
            <p className="mt-1 text-sm text-[#73685E] dark:text-[#C2B2A5]">
              {pageMeta.subtitle}
            </p>
          </div>

          {/* Tab 1: Report Issue */}
          {activeTab === 'report' && (
            <section className="mx-auto max-w-xl space-y-4">
              {ticketBanner?.ticket && (
                <div
                  className={`rounded-3xl border px-5 py-4 text-sm ${
                    ticketBanner.isDuplicate
                      ? 'border-amber-300 bg-[#FFEDD1] text-[#161616]'
                      : 'border-[#72B0AB] bg-[#72B0AB]/20 text-[#161616] dark:text-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {ticketBanner.isDuplicate ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4D8B86] dark:text-[#72B0AB]" />
                    )}
                    <div className="space-y-0.5">
                      <p className="font-semibold">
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
                className="space-y-4 rounded-3xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 p-6 backdrop-blur-md dark:border-white/[0.09] dark:bg-[#2B231F]/84"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#73685E] dark:text-[#C2B2A5]">
                    Issue Details
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#72B0AB]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#3F7A75] dark:text-[#72B0AB]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#72B0AB]" />
                    Auto-routed: {autoRoutePreview}
                  </span>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Issue Category
                  </label>
                  <Select
                    wrapperClassName="w-full"
                    value={issueCategory}
                    onChange={(e) => setIssueCategory(e.target.value)}
                    className="w-full rounded-2xl border border-black/[0.07] bg-[#F6EDE0]/50 text-sm text-[#2E2925] focus:border-[#72B0AB] focus:outline-none dark:border-white/[0.08] dark:bg-[#352C27] dark:text-[#F5ECE2]"
                  >
                    <option value="Auto-detect">Auto-detect from description</option>
                    {(departments || []).map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                    <option value="Other / Unlisted">Other / Unlisted</option>
                  </Select>
                </div>

                {issueCategory === 'Other / Unlisted' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Custom Issue Type *
                    </label>
                    <input
                      type="text"
                      required
                      value={customIssueType}
                      onChange={(e) => setCustomIssueType(e.target.value)}
                      placeholder="e.g., Lost & Found or ID Card Desk"
                      className="w-full rounded-2xl border border-black/[0.07] bg-[#F6EDE0]/50 px-3.5 py-2.5 text-sm text-[#2E2925] placeholder-neutral-400 focus:border-[#72B0AB] focus:outline-none dark:border-white/[0.08] dark:bg-[#352C27] dark:text-[#F5ECE2] dark:placeholder-neutral-500"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Wi-Fi outage or Water supply issue"
                    className="w-full rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 px-3.5 py-2.5 text-sm text-[#161616] placeholder-neutral-400 focus:border-[#72B0AB] focus:outline-none dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-white dark:placeholder-neutral-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Kaveri Bhawan"
                    className="w-full rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 px-3.5 py-2.5 text-sm text-[#161616] placeholder-neutral-400 focus:border-[#72B0AB] focus:outline-none dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-white dark:placeholder-neutral-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional details for routing and priority..."
                    className="w-full rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 px-3.5 py-2.5 text-sm text-[#161616] placeholder-neutral-400 focus:border-[#72B0AB] focus:outline-none dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-white dark:placeholder-neutral-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Photo Attachment (Optional)
                  </label>
                  {photo ? (
                    <div className="flex items-center justify-between rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 p-2.5 dark:border-[#35302B] dark:bg-[#1F1D1B]">
                      <div className="flex items-center gap-3">
                        <img
                          src={photo}
                          alt="Issue preview"
                          className="h-12 w-12 rounded-xl border border-[#EEDBBF] object-cover dark:border-[#35302B]"
                        />
                        <span className="text-xs text-neutral-600 dark:text-neutral-300">
                          Image attached (compressed)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPhoto(null)}
                        aria-label="Remove photo"
                        className="rounded-full border border-[#EEDBBF] bg-white p-1.5 text-neutral-500 hover:text-[#161616] dark:border-[#35302B] dark:bg-[#262320] dark:text-neutral-400 dark:hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[#EEDBBF] bg-[#FFF8EE]/60 px-3 py-3 text-xs text-neutral-500 transition-colors hover:border-[#72B0AB] hover:text-[#161616] dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-neutral-400 dark:hover:border-[#72B0AB] dark:hover:text-white">
                      <ImageIcon className="h-4 w-4" />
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
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#72B0AB] px-4 py-2.5 text-sm font-semibold text-[#161616] transition-opacity hover:opacity-90"
                >
                  <Plus className="h-4 w-4" />
                  <span>Submit Issue</span>
                </button>
              </form>
            </section>
          )}

          {/* Tab 2: Live Tickets (Stats + Filters + Urgent-First Table) */}
          {activeTab === 'tickets' && (
            <section className="space-y-5">
              <TicketStatsBar
                issues={normalizedIssues}
                criticalOnly={criticalOnly}
                onToggleCritical={() => setCriticalOnly((prev) => !prev)}
              />

              <div className="space-y-3">
                {/* Pill Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 p-3 backdrop-blur-md dark:border-white/[0.09] dark:bg-[#2B231F]/84">
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={deptFilter}
                      onChange={(e) => setDeptFilter(e.target.value)}
                      className="rounded-lg border border-[#E6D8C5] bg-[#F6EDE0]/60 text-xs font-medium text-[#2E2925] focus:border-[#72B0AB] focus:outline-none dark:border-[#52463F] dark:bg-[#352C27] dark:text-[#F5ECE2]"
                    >
                      {departmentOptions.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept === 'All' ? 'All Departments' : dept}
                        </option>
                      ))}
                    </Select>

                    <Select
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value)}
                      className="rounded-lg border border-[#E6D8C5] bg-[#F6EDE0]/60 text-xs font-medium text-[#2E2925] focus:border-[#72B0AB] focus:outline-none dark:border-[#52463F] dark:bg-[#352C27] dark:text-[#F5ECE2]"
                    >
                      {['All', 'Critical', 'High', 'Medium', 'Low'].map((p) => (
                        <option key={p} value={p}>
                          {p === 'All' ? 'All Priorities' : p}
                        </option>
                      ))}
                    </Select>

                    <div className="inline-flex rounded-lg border border-[#E6D8C5] bg-[#F6EDE0]/60 p-0.5 dark:border-[#52463F] dark:bg-[#352C27]">
                      {['All', 'Open', 'Resolved'].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setStatusFilter(s)}
                          className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                            statusFilter === s
                              ? 'bg-[#72B0AB] text-[#161616]'
                              : 'text-[#73685E] hover:text-[#2E2925] dark:text-[#C2B2A5] dark:hover:text-[#F5ECE2]'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex rounded-lg border border-[#E6D8C5] bg-[#F6EDE0]/60 p-0.5 dark:border-[#52463F] dark:bg-[#352C27]">
                      {[
                        { id: 'table', label: 'Table' },
                        { id: 'cards', label: 'Cards' },
                      ].map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setTicketView(v.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                            ticketView === v.id
                              ? 'bg-[#FFFCF8] text-[#2E2925] shadow-xs dark:bg-[#231D1A] dark:text-[#F5ECE2]'
                              : 'text-[#73685E] hover:text-[#2E2925] dark:text-[#C2B2A5] dark:hover:text-[#F5ECE2]'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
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
                        setCriticalOnly(false);
                      }}
                      className="rounded-lg border border-[#E6D8C5] bg-[#F6EDE0]/60 px-3 py-1 text-xs font-medium text-[#2E2925] hover:border-[#72B0AB] dark:border-[#52463F] dark:bg-[#352C27] dark:text-[#F5ECE2]"
                    >
                      Clear filters
                    </button>
                  )}
                </div>

                {/* Scannable Live Tickets Table or Cards */}
                {ticketView === 'cards' ? (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredTickets.map((ticket) => {
                      const isResolved = ticket.status === 'resolved';
                      const slaText = getSlaCountdown(ticket.slaDeadline, ticket.status);
                      const isBreached = slaText === 'Breached';
                      return (
                        <div
                          key={ticket.id}
                          onClick={() => setSelectedTicketId(ticket.id)}
                          className="cursor-pointer rounded-2xl border border-black/[0.07] bg-[#FFFCF8] p-4 transition-colors duration-150 hover:border-[#72B0AB] dark:border-white/[0.08] dark:bg-[#2F2723]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-tech text-[11px] text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                              {ticket.id}
                            </span>
                            <span
                              className={`font-mono-tech text-[11px] tabular-nums ${
                                isBreached
                                  ? 'font-medium text-[#B95248] dark:text-[#E07A70]'
                                  : 'text-[#73685E] dark:text-[#C2B2A5]'
                              }`}
                            >
                              {slaText}
                            </span>
                          </div>
                          <h3 className="mt-2 line-clamp-2 text-sm font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                            {ticket.title}
                          </h3>
                          <p className="mt-1 text-xs text-[#73685E] dark:text-[#C2B2A5]">
                            {ticket.location} · {ticket.department}
                          </p>
                          <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-2.5 text-xs dark:border-white/[0.07]">
                            <span className="font-mono-tech text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                              {ticket.reportCount || 1}x · {ticket.verifications || 0}✓
                            </span>
                            <span className="font-medium text-[#3F7A75] dark:text-[#72B0AB]">
                              {isResolved ? 'Resolved' : ticket.priority}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                <div className="w-full overflow-x-auto rounded-3xl border border-[#261F1B]/[0.08] bg-[#FCF9F4]/86 backdrop-blur-md dark:border-white/[0.09] dark:bg-[#2B231F]/84">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-black/[0.07] text-xs uppercase tracking-wider text-[#73685E] dark:border-white/[0.08] dark:text-[#C2B2A5]">
                        <th className="min-w-[260px] px-4 py-3 font-medium">Issue</th>
                        <th className="px-3 py-3 font-medium">Department</th>
                        <th className="px-3 py-3 font-medium">Priority</th>
                        <th className="px-3 py-3 font-medium">SLA</th>
                        <th className="px-3 py-3 font-medium text-right">Signal</th>
                        <th className="px-4 py-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEDBBF]/70 dark:divide-[#35302B]">
                      {filteredTickets.map((ticket) => {
                        const isResolved = ticket.status === 'resolved';
                        const badgeClass =
                          PRIORITY_BADGE[ticket.priority] || PRIORITY_BADGE.Low;

                        if (expressParams) {
    const targetBooking = bookings.find((b) => b.id === expressParams.approveId) || null;
    return (
      <ExpressApprovalView
        booking={targetBooking}
        token={expressParams.token}
        intent={expressParams.intent}
        onDecide={(id, tok, status, remark) => {
          decideBookingByToken(id, tok, status, remark);
          addToast(`Booking ${status}`);
        }}
        onExit={() => {
          window.history.replaceState({}, '', window.location.pathname);
          setExpressParams(null);
        }}
      />
    );
  }

  if (isExploreOpen) {
    return (
      <>
        <ExploreCampus
          bookings={bookings}
          clubs={clubs}
          theme={theme}
          isAuthenticated={isAuthenticated}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onToggleRsvp={(id) => {
            const added = toggleEventRsvp(id);
            addToast(added ? 'Added to Interested events' : 'Removed from Interested events');
            return added;
          }}
          onBackToPortal={() => {
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              window.history.replaceState({}, '', url.pathname + url.search);
            }
            setIsExploreOpen(false);
          }}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onLogin={login}
        onOpenExplore={() => setIsExploreOpen(true)}
      />
    );
  }

  return (
                          <tr
                            key={ticket.id}
                            onClick={() => setSelectedTicketId(ticket.id)}
                            className="cursor-pointer transition-colors hover:bg-[#FFF8EE]/80 dark:hover:bg-[#1F1D1B]/70"
                          >
                            <td className="px-5 py-3.5">
                              <div className="font-semibold text-[#161616] dark:text-white">
                                {ticket.title}
                              </div>
                              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                {ticket.id} · {ticket.location}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-neutral-600 dark:text-neutral-300">
                              {ticket.department}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    ticket.priority === 'Critical'
                                      ? 'bg-[#B95248] dark:bg-[#E07A70]'
                                      : ticket.priority === 'High'
                                      ? 'bg-[#C99B4E]'
                                      : ticket.priority === 'Medium'
                                      ? 'bg-[#72B0AB]'
                                      : 'bg-[#73685E] dark:bg-[#C2B2A5]'
                                  }`}
                                />
                                {ticket.priority}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-xs tabular-nums">
                              {(() => {
                                const slaText = getSlaCountdown(ticket.slaDeadline, ticket.status);
                                const isBreached = slaText === 'Breached';
                                if (expressParams) {
    const targetBooking = bookings.find((b) => b.id === expressParams.approveId) || null;
    return (
      <ExpressApprovalView
        booking={targetBooking}
        token={expressParams.token}
        intent={expressParams.intent}
        onDecide={(id, tok, status, remark) => {
          decideBookingByToken(id, tok, status, remark);
          addToast(`Booking ${status}`);
        }}
        onExit={() => {
          window.history.replaceState({}, '', window.location.pathname);
          setExpressParams(null);
        }}
      />
    );
  }

  if (isExploreOpen) {
    return (
      <>
        <ExploreCampus
          bookings={bookings}
          clubs={clubs}
          theme={theme}
          isAuthenticated={isAuthenticated}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onToggleRsvp={(id) => {
            const added = toggleEventRsvp(id);
            addToast(added ? 'Added to Interested events' : 'Removed from Interested events');
            return added;
          }}
          onBackToPortal={() => {
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              window.history.replaceState({}, '', url.pathname + url.search);
            }
            setIsExploreOpen(false);
          }}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onLogin={login}
        onOpenExplore={() => setIsExploreOpen(true)}
      />
    );
  }

  return (
                                  <span
                                    className={
                                      isBreached
                                        ? 'font-medium text-[#B95248] dark:text-[#E07A70]'
                                        : 'text-neutral-600 dark:text-neutral-300'
                                    }
                                  >
                                    {slaText}
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono-tech text-xs text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                              {ticket.reportCount || 1}x · {ticket.verifications || 0}✓
                            </td>
                            <td
                              className="px-5 py-3.5 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center justify-end gap-2">
                                {ticket.photo && (
                                  <button
                                    type="button"
                                    onClick={() => setPhotoModalUrl(ticket.photo)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#DFC9A8] px-2.5 py-1 text-xs font-medium text-[#2A231E] transition-colors hover:bg-[#F0DEC3]/60 dark:border-[#44362E] dark:text-[#F4E6D8] dark:hover:bg-[#261E1A]"
                                  >
                                    <ImageIcon className="h-3.5 w-3.5" />
                                    <span>Photo</span>
                                  </button>
                                )}

                                {!isResolved && role !== 'faculty_admin' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      verifyTicket(ticket.id);
                                      addToast(`Confirmed issue ${ticket.id}`);
                                    }}
                                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#72B0AB]/50 px-2.5 py-1 text-xs font-medium text-[#3F7A75] transition-colors hover:bg-[#72B0AB]/15 dark:text-[#72B0AB]"
                                  >
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    <span>Confirm Issue</span>
                                  </button>
                                )}

                                {!isResolved && role === 'faculty_admin' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      resolveTicket(ticket.id);
                                      addToast(`Resolved ticket ${ticket.id}`);
                                    }}
                                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#72B0AB]/50 px-2.5 py-1 text-xs font-medium text-[#3F7A75] transition-colors hover:bg-[#72B0AB]/15 dark:text-[#72B0AB]"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>Resolve</span>
                                  </button>
                                )}

                                {isResolved && (
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3F7A75] dark:text-[#72B0AB]">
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
                          <td colSpan={7} className="px-4 py-12 text-center">
                            <div className="mx-auto flex max-w-xs flex-col items-center gap-2">
                              <ListChecks className="h-6 w-6 text-[#73685E]/60 dark:text-[#C2B2A5]/60" />
                              <p className="text-xs text-[#73685E] dark:text-[#C2B2A5]">
                                No tickets match your current filters.
                              </p>
                              {hasActiveFilters && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSearchQuery('');
                                    setDeptFilter('All');
                                    setPriorityFilter('All');
                                    setStatusFilter('All');
                                    setSelectedBlock(null);
                                    setCriticalOnly(false);
                                  }}
                                  className="mt-1 rounded-lg border border-black/[0.07] bg-[#F6EDE0]/60 px-3 py-1 text-xs font-medium text-[#2E2925] hover:border-[#72B0AB] dark:border-white/[0.08] dark:bg-[#352C27] dark:text-[#F5ECE2]"
                                >
                                  Reset filters
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                )}
              </div>
            </section>
          )}

          {/* Tab: Analytics */}
          {activeTab === 'analytics' && (
            <section className="space-y-5">
              <div className="inline-flex rounded-lg border border-[#E6D8C5] bg-[#FFFCF8] p-1 dark:border-[#52463F] dark:bg-[#3F352F]">
                {['All', 'Block Status', 'Departments'].map((view) => (
                  <button
                    key={view}
                    type="button"
                    onClick={() => setAnalyticsView(view)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      analyticsView === view
                        ? 'bg-[#72B0AB] text-[#161616]'
                        : 'text-[#73685E] hover:text-[#2E2925] dark:text-[#C2B2A5] dark:hover:text-[#F5ECE2]'
                    }`}
                  >
                    {view}
                  </button>
                ))}
              </div>

              <div
                className={`grid gap-5 ${
                  analyticsView === 'All' ? 'lg:grid-cols-12' : 'grid-cols-1'
                }`}
              >
                {(analyticsView === 'All' || analyticsView === 'Block Status') && (
                  <div className={analyticsView === 'All' ? 'lg:col-span-7' : ''}>
                    <Suspense
                      fallback={
                        <div className="h-64 animate-pulse rounded-3xl border border-black/[0.07] bg-[#FFFCF8] dark:border-white/[0.08] dark:bg-[#2F2723]" />
                      }
                    >
                      <CampusHeatmap
                        blocks={campusBlocks}
                        issues={normalizedIssues}
                        selectedBlock={selectedBlock}
                        onSelectBlock={(block) => {
                          setSelectedBlock((prev) => (prev === block ? null : block));
                          setActiveTab('tickets');
                        }}
                      />
                    </Suspense>
                  </div>
                )}

                {(analyticsView === 'All' || analyticsView === 'Departments') && (
                  <div className={analyticsView === 'All' ? 'lg:col-span-5' : ''}>
                    <DepartmentChart issues={normalizedIssues} />
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Tab 3: Book Resource */}
          {activeTab === 'bookings' && (
            <section className="space-y-6">
              <VenueTimeline room={room} date={date} bookings={bookings} />

              {role === 'faculty_admin' &&
                bookings.some((b) => b.approvalStatus === 'Pending') && (
                  <div className="rounded-3xl border border-[#EEDBBF] bg-white p-5 dark:border-[#35302B] dark:bg-[#262320]">
                    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Pending Club Requests
                    </h2>
                    <div className="divide-y divide-[#EEDBBF]/70 dark:divide-[#35302B]">
                      {bookings
                        .filter((b) => b.approvalStatus === 'Pending')
                        .map((b) => (
                          <div
                            key={b.id}
                            className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                          >
                            <div>
                              <p className="text-sm font-semibold text-[#161616] dark:text-white">
                                {b.room} · <span className="text-amber-600 dark:text-amber-300">Pending</span>
                              </p>
                              <p className="text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                                {b.purpose} · {b.bookedBy} · {b.date} ({b.startTime}–{b.endTime})
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => updateBookingStatus(b.id, 'Approved')}
                                className="rounded-full bg-[#72B0AB] px-3 py-1 text-xs font-semibold text-[#161616] hover:opacity-90"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => updateBookingStatus(b.id, 'Rejected')}
                                className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-4">
                  {role === 'student' ? (
                    <div className="rounded-3xl border border-[#EEDBBF] bg-white p-6 dark:border-[#35302B] dark:bg-[#262320]">
                      <h2 className="text-base font-semibold text-[#161616] dark:text-white">
                        Room & Venue Bookings
                      </h2>
                      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                        Room & venue bookings are restricted to Club & Faculty Admins. Students can view live availability below.
                      </p>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleBookingSubmit}
                      className="space-y-4 rounded-3xl border border-[#EEDBBF] bg-white p-6 dark:border-[#35302B] dark:bg-[#262320]"
                    >
                      <h2 className="text-base font-semibold text-[#161616] dark:text-white">
                        Book Room / Hall
                      </h2>

                      {role === 'club_admin' && (
                        <div>
                          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Club / Society *
                          </label>
                          <Select
                            wrapperClassName="w-full"
                            value={clubName}
                            onChange={(e) => setClubName(e.target.value)}
                            className="w-full rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 text-sm text-[#161616] focus:border-[#72B0AB] focus:outline-none dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-white"
                          >
                            {(studentClubs || []).map((club) => (
                              <option key={club} value={club}>
                                {club}
                              </option>
                            ))}
                          </Select>
                        </div>
                      )}

                      <div>
                        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                          Room / Hall *
                        </label>
                        <Select
                          wrapperClassName="w-full"
                          value={room}
                          onChange={(e) => setRoom(e.target.value)}
                          className="w-full rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 text-sm text-[#161616] focus:border-[#72B0AB] focus:outline-none dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-white"
                        >
                          {(rooms || []).map((r) => (
                            <option key={r.id} value={r.name}>
                              {r.name} (Cap: {r.capacity})
                            </option>
                          ))}
                        </Select>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Date *
                          </label>
                          <input
                            type="date"
                            required
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 px-3 py-2 text-sm text-[#161616] tabular-nums focus:border-[#72B0AB] focus:outline-none dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Start *
                          </label>
                          <input
                            type="time"
                            required
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            className="w-full rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 px-3 py-2 text-sm text-[#161616] tabular-nums focus:border-[#72B0AB] focus:outline-none dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            End *
                          </label>
                          <input
                            type="time"
                            required
                            value={endTime}
                            onChange={(e) => setEndTime(e.target.value)}
                            className="w-full rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 px-3 py-2 text-sm text-[#161616] tabular-nums focus:border-[#72B0AB] focus:outline-none dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                          Faculty Approver Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={facultyEmail}
                          onChange={(e) => setFacultyEmail(e.target.value)}
                          placeholder="faculty.ops@campus.edu"
                          className="w-full rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 px-3.5 py-2.5 text-sm text-[#161616] placeholder-neutral-400 focus:border-[#72B0AB] focus:outline-none dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-white dark:placeholder-neutral-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                          Purpose
                        </label>
                        <input
                          type="text"
                          value={purpose}
                          onChange={(e) => setPurpose(e.target.value)}
                          placeholder="e.g., Robotics Sprint or Team Sync"
                          className="w-full rounded-2xl border border-[#EEDBBF] bg-[#FFF8EE]/60 px-3.5 py-2.5 text-sm text-[#161616] placeholder-neutral-400 focus:border-[#72B0AB] focus:outline-none dark:border-[#35302B] dark:bg-[#1F1D1B] dark:text-white dark:placeholder-neutral-500"
                        />
                      </div>

                      <div className="space-y-2.5 rounded-2xl border border-[#261F1B]/[0.08] bg-[#F6EDE0]/50 p-3.5 dark:border-white/[0.08] dark:bg-[#1E1916]/60">
                        <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-[#2E2925] dark:text-[#F5ECE2]">
                          <span>List on Public Campus Showcase once approved</span>
                          <input
                            type="checkbox"
                            checked={isPublicEvent}
                            onChange={(e) => setIsPublicEvent(e.target.checked)}
                            className="h-4 w-4 accent-[#2F6662]"
                          />
                        </label>
                        {isPublicEvent && (
                          <input
                            type="text"
                            value={eventSummary}
                            onChange={(e) => setEventSummary(e.target.value)}
                            placeholder="Public event summary (shown on Explore Campus)"
                            className="w-full rounded-xl border border-[#261F1B]/[0.08] bg-[#FCF9F4] px-3 py-2 text-xs text-[#2E2925] placeholder-[#73685E] focus:border-[#72B0AB] focus:outline-none dark:border-white/[0.08] dark:bg-[#2B231F] dark:text-[#F5ECE2]"
                          />
                        )}
                      </div>

                      <button
                        type="submit"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#72B0AB] px-4 py-2.5 text-sm font-semibold text-[#161616] transition-opacity hover:opacity-90"
                      >
                        <Calendar className="h-4 w-4" />
                        <span>Request Booking (Pending Faculty Approval)</span>
                      </button>
                    </form>
                  )}

                  {bookingFeedback && (
                    <div
                      className={`rounded-3xl border px-5 py-4 text-sm ${
                        bookingFeedback.success
                          ? 'border-[#72B0AB] bg-[#72B0AB]/20 text-[#161616] dark:text-white'
                          : 'border-red-300 bg-red-50 text-red-900 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200'
                      }`}
                    >
                      {bookingFeedback.success ? (
                        <p className="font-medium tabular-nums">
                          {bookingFeedback.booking.approvalStatus === 'Pending'
                            ? `Requested (Pending Approval): ${bookingFeedback.booking.room} (${bookingFeedback.booking.startTime}–${bookingFeedback.booking.endTime})`
                            : `Confirmed: ${bookingFeedback.booking.room} (${bookingFeedback.booking.startTime}–${bookingFeedback.booking.endTime})`}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          <p className="font-medium">
                            Conflict with {bookingFeedback.conflictingBooking?.purpose || 'existing booking'}.
                          </p>
                          {bookingFeedback.suggestedSlot && (
                            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#EEDBBF] bg-white px-3 py-2 text-xs dark:border-[#35302B] dark:bg-[#1F1D1B]">
                              <span className="tabular-nums text-neutral-600 dark:text-neutral-300">
                                Next 1-hr slot:{' '}
                                <strong className="text-[#161616] dark:text-white">
                                  {bookingFeedback.suggestedSlot.startTime}–{bookingFeedback.suggestedSlot.endTime}
                                </strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleApplySuggestedSlot(bookingFeedback.suggestedSlot)}
                                className="rounded-full bg-[#72B0AB] px-3 py-1 font-semibold text-[#161616]"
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

                <div className="rounded-3xl border border-[#EEDBBF] bg-white p-6 dark:border-[#35302B] dark:bg-[#262320]">
                  <h3 className="mb-4 text-base font-semibold text-[#161616] dark:text-white">
                    Current Bookings
                  </h3>
                  <div className="divide-y divide-[#EEDBBF]/70 dark:divide-[#35302B]">
                    {bookings.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-[#161616] dark:text-white">
                              {b.room}
                            </p>
                            {b.approvalStatus === 'Pending' && (
                              <span className="rounded-full bg-[#FFEDD1] px-2 py-0.5 text-[11px] font-semibold text-[#161616]">
                                Pending
                              </span>
                            )}
                            {b.approvalStatus === 'Approved' && b.isPublicEvent && (
                              <span className="rounded-full bg-[#72B0AB]/20 px-2 py-0.5 text-[10px] font-semibold text-[#2F6662] dark:text-[#72B0AB]">
                                Live on Showcase · {b.rsvpCount || 0} RSVPs
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            {b.purpose} · {b.bookedBy}
                          </p>
                        </div>
                        <div className="text-right text-xs text-neutral-600 tabular-nums dark:text-neutral-300">
                          <p className="font-medium">{b.date}</p>
                          <p className="text-neutral-400">
                            {b.startTime}–{b.endTime}
                          </p>
                          {b.approvalStatus === 'Approved' && (
                            <button
                              type="button"
                              onClick={() => generateAllotmentSlip(b)}
                              className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#72B0AB]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#2F6662] hover:bg-[#72B0AB]/30 dark:text-[#72B0AB]"
                            >
                              <FileDown className="h-3 w-3" />
                              <span>Allotment Slip</span>
                            </button>
                          )}
                          {b.approvalStatus === 'Pending' && b.approvalToken && (
                            <div className="mt-1 flex items-center justify-end gap-1.5">
                              <a
                                href={buildMailtoHref(b)}
                                className="rounded-full border border-[#261F1B]/[0.12] px-2 py-0.5 text-[10px] font-medium hover:border-[#72B0AB] dark:border-white/[0.12]"
                              >
                                Email App
                              </a>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(buildApprovalUrl(b, 'approve'));
                                  addToast('Approval link copied');
                                }}
                                className="rounded-full border border-[#261F1B]/[0.12] px-2 py-0.5 text-[10px] font-medium hover:border-[#72B0AB] dark:border-white/[0.12]"
                              >
                                Copy Link
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}
          {/* Tab 4: Faculty Admin Approvals */}
          {activeTab === 'approvals' && role === 'faculty_admin' && (
            <section className="space-y-6">
              <div className="rounded-3xl border border-[#E6D8C5] bg-[#FFFCF8] p-6 dark:border-[#52463F] dark:bg-[#3F352F]">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                      Pending Club Booking Requests
                    </h2>
                    <span className="text-xs text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                      {pendingBookings.length} pending
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-[#73685E] dark:text-[#C2B2A5]">
                      Assigned Branch:
                    </label>
                    <Select
                      value={adminBranch}
                      onChange={(e) => setAdminBranch(e.target.value)}
                      className="rounded-lg border border-[#E6D8C5] bg-[#F6EDE0]/60 text-xs font-medium text-[#2E2925] focus:border-[#72B0AB] focus:outline-none dark:border-[#52463F] dark:bg-[#352C27] dark:text-[#F5ECE2]"
                    >
                      {[
                        'All Branches',
                        'CSE & IT',
                        'Mechanical',
                        'Civil & Estate',
                        'Student Affairs',
                        'Central Auditorium',
                      ].map((branch) => (
                        <option key={branch} value={branch}>
                          {branch}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                {pendingBookings.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#73685E] dark:text-[#C2B2A5]">
                    All caught up — no pending booking requests.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#E6D8C5] text-xs uppercase tracking-wider text-[#73685E] dark:border-[#52463F] dark:text-[#C2B2A5]">
                          <th className="py-3 pr-4 font-medium">Room</th>
                          <th className="px-4 py-3 font-medium">Club / Society</th>
                          <th className="px-4 py-3 font-medium">Branch</th>
                          <th className="px-4 py-3 font-medium">Requested Slot</th>
                          <th className="py-3 pl-4 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6D8C5]/70 dark:divide-[#52463F]">
                        {pendingBookings.map((b) => {
                          const reqBranch = b.branch || 'Student Affairs';
                          const canManage =
                            adminBranch === 'All Branches' || adminBranch === reqBranch;

                          if (expressParams) {
    const targetBooking = bookings.find((b) => b.id === expressParams.approveId) || null;
    return (
      <ExpressApprovalView
        booking={targetBooking}
        token={expressParams.token}
        intent={expressParams.intent}
        onDecide={(id, tok, status, remark) => {
          decideBookingByToken(id, tok, status, remark);
          addToast(`Booking ${status}`);
        }}
        onExit={() => {
          window.history.replaceState({}, '', window.location.pathname);
          setExpressParams(null);
        }}
      />
    );
  }

  if (isExploreOpen) {
    return (
      <>
        <ExploreCampus
          bookings={bookings}
          clubs={clubs}
          theme={theme}
          isAuthenticated={isAuthenticated}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onToggleRsvp={(id) => {
            const added = toggleEventRsvp(id);
            addToast(added ? 'Added to Interested events' : 'Removed from Interested events');
            return added;
          }}
          onBackToPortal={() => {
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              window.history.replaceState({}, '', url.pathname + url.search);
            }
            setIsExploreOpen(false);
          }}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onLogin={login}
        onOpenExplore={() => setIsExploreOpen(true)}
      />
    );
  }

  return (
                            <tr key={b.id}>
                              <td className="py-3.5 pr-4 font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                                {b.room}
                              </td>
                              <td className="px-4 py-3.5 text-xs text-[#73685E] dark:text-[#C2B2A5]">
                                {b.bookedBy} · {b.purpose}
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="rounded-lg border border-[#E6D8C5] bg-[#F6EDE0]/60 px-2 py-0.5 text-xs font-medium text-[#2E2925] dark:border-[#52463F] dark:bg-[#352C27] dark:text-[#F5ECE2]">
                                  {reqBranch}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-xs text-[#73685E] tabular-nums dark:text-[#C2B2A5]">
                                {b.date} ({b.startTime}–{b.endTime})
                              </td>
                              <td className="py-3.5 pl-4 text-right">
                                {canManage ? (
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateBookingStatus(b.id, 'Approved');
                                        addToast(`Approved booking for ${b.room}`);
                                      }}
                                      className="rounded-lg bg-[#72B0AB] px-3 py-1 text-xs font-semibold text-[#161616] hover:opacity-90"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateBookingStatus(b.id, 'Rejected');
                                        addToast(`Rejected booking for ${b.room}`);
                                      }}
                                      className="rounded-lg border border-red-300/70 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-800 hover:bg-red-500/20 dark:border-red-800/50 dark:text-red-300"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-xs italic text-[#73685E] dark:text-[#C2B2A5]">
                                    Managed by {reqBranch}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#EEDBBF] bg-white p-6 dark:border-[#35302B] dark:bg-[#262320]">
                <h3 className="mb-3 text-sm font-semibold text-[#161616] dark:text-white">
                  Recent Decisions
                </h3>
                <div className="divide-y divide-[#EEDBBF]/70 dark:divide-[#35302B]">
                  {decidedBookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#161616] dark:text-white">
                          {b.room}
                        </p>
                        <p className="text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                          {b.bookedBy} · {b.date} ({b.startTime}–{b.endTime})
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-semibold ${
                            b.approvalStatus === 'Approved'
                              ? 'text-[#4D8B86] dark:text-[#72B0AB]'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {b.approvalStatus}
                        </span>
                        {b.approvalStatus === 'Approved' && (
                          <button
                            type="button"
                            onClick={() => generateAllotmentSlip(b)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#72B0AB]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#2F6662] hover:bg-[#72B0AB]/30 dark:text-[#72B0AB]"
                          >
                            <FileDown className="h-3 w-3" />
                            <span>Allotment Slip</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#161616] px-2 py-2 text-white md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          if (expressParams) {
    const targetBooking = bookings.find((b) => b.id === expressParams.approveId) || null;
    return (
      <ExpressApprovalView
        booking={targetBooking}
        token={expressParams.token}
        intent={expressParams.intent}
        onDecide={(id, tok, status, remark) => {
          decideBookingByToken(id, tok, status, remark);
          addToast(`Booking ${status}`);
        }}
        onExit={() => {
          window.history.replaceState({}, '', window.location.pathname);
          setExpressParams(null);
        }}
      />
    );
  }

  if (isExploreOpen) {
    return (
      <>
        <ExploreCampus
          bookings={bookings}
          clubs={clubs}
          theme={theme}
          isAuthenticated={isAuthenticated}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onToggleRsvp={(id) => {
            const added = toggleEventRsvp(id);
            addToast(added ? 'Added to Interested events' : 'Removed from Interested events');
            return added;
          }}
          onBackToPortal={() => {
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              window.history.replaceState({}, '', url.pathname + url.search);
            }
            setIsExploreOpen(false);
          }}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onLogin={login}
        onOpenExplore={() => setIsExploreOpen(true)}
      />
    );
  }

  return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                isActive ? 'bg-white font-semibold text-[#161616]' : 'text-neutral-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Ticket Detail Slide-Over Drawer */}
      <TicketDrawer
        ticket={selectedTicket}
        role={role}
        getSlaCountdown={getSlaCountdown}
        getEscalationAuthority={getEscalationAuthority}
        onClose={() => setSelectedTicketId(null)}
        onVerify={(id) => {
          verifyTicket(id);
          addToast(`Confirmed issue ${id}`);
        }}
        onResolve={(id) => {
          resolveTicket(id);
          addToast(`Resolved ticket ${id}`);
        }}
        onOpenPhoto={(url) => setPhotoModalUrl(url)}
      />

      {/* Command Palette (Ctrl + K) */}
      <Suspense fallback={null}>
        <CommandPalette
          isOpen={isPaletteOpen}
          onClose={() => setIsPaletteOpen(false)}
          tickets={tickets}
          role={role}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onSelectTab={(tab) => setActiveTab(tab)}
          onSelectTicket={(id) => setSelectedTicketId(id)}
        />
      </Suspense>

      {/* Toast Notifications */}
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      {/* Photo Lightbox Modal */}
      {photoModalUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPhotoModalUrl(null)}
        >
          <div
            className="relative max-w-2xl rounded-3xl border border-[#35302B] bg-[#161616] p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPhotoModalUrl(null)}
              aria-label="Close photo preview"
              className="absolute right-3 top-3 rounded-full border border-[#35302B] bg-[#1F1D1B] p-1.5 text-neutral-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={photoModalUrl}
              alt="Ticket attachment"
              className="max-h-[80vh] rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
