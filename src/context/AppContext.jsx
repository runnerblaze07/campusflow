import { createContext, useContext, useEffect, useState } from 'react';
import {
  bumpPriorityOnDuplicate,
  checkBookingConflict,
  classifyAndRoute,
  findDuplicateTicket,
} from '../lib/automation';
import { supabase } from '../lib/supabase';
import {
  CAMPUS_BLOCKS,
  DEPARTMENTS,
  ESCALATION_AUTHORITIES,
  INITIAL_CLUBS,
  INITIAL_ISSUES,
  INITIAL_ROOMS,
  STUDENT_CLUBS,
} from '../data/mockData';

const STORAGE_KEY = 'campusflow_state_v2';
const AUTH_KEY = 'campusflow_auth';

function mapInitialTickets(issues) {
  return issues.map((issue) => {
    const createdMs = issue.createdAt ? new Date(issue.createdAt).getTime() : Date.now();
    const slaHours = issue.slaHours ?? 24;
    const slaDeadline =
      issue.slaDeadline || new Date(createdMs + slaHours * 60 * 60 * 1000).toISOString();

    return {
      ...issue,
      status: String(issue.status || 'Open').toLowerCase() === 'resolved' ? 'resolved' : 'open',
      reportCount: issue.duplicateCount ?? issue.reportCount ?? 1,
      verifications: issue.upvotes ?? issue.verifications ?? (issue.verified ? 1 : 0),
      slaHours,
      slaDeadline,
    };
  });
}

function inferBookingBranch(roomName = '', bookedBy = '') {
  const text = `${roomName} ${bookedBy}`.toLowerCase();
  if (text.includes('coding') || text.includes('robotics') || text.includes('ai')) {
    return 'CSE & IT';
  }
  if (text.includes('mechanical') || text.includes('workshop')) {
    return 'Mechanical';
  }
  if (text.includes('civil') || text.includes('estate')) {
    return 'Civil & Estate';
  }
  if (text.includes('auditorium') || text.includes('hall')) {
    return 'Central Auditorium';
  }
  return 'Student Affairs';
}

function mapInitialBookings(rooms) {
  const today = new Date().toISOString().slice(0, 10);
  return rooms
    .filter((room) => String(room.status).toLowerCase() === 'booked')
    .map((room, index) => ({
      id: `bkg-${room.id || index + 1}`,
      room: room.name,
      date: today,
      startTime: index === 0 ? '14:00' : index === 1 ? '16:00' : '14:30',
      endTime: index === 0 ? '17:00' : index === 1 ? '18:00' : '16:30',
      purpose: room.bookedBy ? `${room.bookedBy} Session` : 'Scheduled Event',
      bookedBy: room.bookedBy || 'Campus Organization',
      branch: inferBookingBranch(room.name, room.bookedBy),
      facultyEmail: room.bookedBy ? 'faculty.ops@campus.edu' : 'faculty@campus.edu',
      approvalToken: '',
      facultyRemark: '',
      decidedAt: null,
      isPublicEvent: index === 0 || index === 1,
      eventSummary:
        index === 0
          ? 'Annual Cultural Showcase & Acoustic Evening — open to all students.'
          : index === 1
          ? 'Open Source Sprint & Campus Tooling Demo Night.'
          : '',
      rsvpCount: index === 0 ? 48 : index === 1 ? 31 : 0,
    }));
}

const INITIAL_STATE = {
  role: 'student',
  currentUser: {
    id: 'stu-1',
    name: 'Aarav Sharma',
    hostel: 'Kaveri Bhawan',
  },
  tickets: mapInitialTickets(INITIAL_ISSUES),
  bookings: mapInitialBookings(INITIAL_ROOMS),
  clubs: INITIAL_CLUBS,
};

function mapDbTicket(row) {
  const createdMs = row.created_at || row.createdAt ? new Date(row.created_at || row.createdAt).getTime() : Date.now();
  const slaHours = row.sla_hours ?? row.slaHours ?? 24;
  const slaDeadline =
    row.sla_deadline || row.slaDeadline || new Date(createdMs + slaHours * 60 * 60 * 1000).toISOString();

  return {
    id: row.id,
    title: row.title || 'Untitled Issue',
    description: row.description || '',
    location: row.location || 'Campus',
    department: row.department || 'General',
    priority: row.priority || 'Low',
    status: String(row.status || 'open').toLowerCase() === 'resolved' ? 'resolved' : 'open',
    reportCount: row.report_count ?? row.reportCount ?? 1,
    verifications: row.confirmations ?? row.confirmed ?? row.verifications ?? 0,
    slaHours,
    slaDeadline,
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    resolvedAt: row.resolved_at || row.resolvedAt || null,
    reportedBy: row.reported_by || row.reportedBy || 'Campus User',
    photo: row.photo || null,
    verified: Boolean(row.verified),
  };
}

function mapDbBooking(row) {
  return {
    id: row.id,
    room: row.room || 'Campus Room',
    date: row.date || new Date().toISOString().slice(0, 10),
    startTime: row.start_time || row.startTime || '10:00',
    endTime: row.end_time || row.endTime || '11:00',
    purpose: row.purpose || 'Scheduled Session',
    bookedBy: row.booked_by || row.bookedBy || 'Campus User',
    branch: row.branch || 'Student Affairs',
    approvalStatus: row.approval_status ?? row.approvalStatus ?? row.status ?? 'Pending',
    facultyEmail: row.faculty_email || row.facultyEmail || 'faculty@campus.edu',
    approvalToken: row.approval_token || row.approvalToken || '',
    facultyRemark: row.faculty_remark || row.facultyRemark || '',
    decidedAt: row.decided_at || row.decidedAt || null,
    isPublicEvent: Boolean(row.is_public_event ?? row.isPublicEvent ?? false),
    eventSummary: row.event_summary ?? row.eventSummary ?? '',
    rsvpCount: row.rsvp_count ?? row.rsvpCount ?? 0,
  };
}

function mapDbClub(row) {
  return {
    ...row,
    memberCount: row.member_count ?? row.memberCount ?? 0,
    foundedYear: row.founded_year ?? row.foundedYear ?? 2020,
    instagramUrl: row.instagram_url ?? row.instagramUrl ?? '',
  };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw);
    return {
      role: parsed.role || INITIAL_STATE.role,
      currentUser: parsed.currentUser || INITIAL_STATE.currentUser,
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : INITIAL_STATE.tickets,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : INITIAL_STATE.bookings,
      clubs: Array.isArray(parsed.clubs) ? parsed.clubs : INITIAL_STATE.clubs,
    };
  } catch {
    return INITIAL_STATE;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [hasRealSession, setHasRealSession] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return localStorage.getItem(AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTH_KEY, String(isAuthenticated));
    } catch {
      // Ignore storage quota errors
    }
  }, [isAuthenticated]);

  // Initial Supabase fetch & Realtime subscriptions (crash-proof)
  useEffect(() => {
    if (!supabase) return;
    let isMounted = true;
    let channel = null;

    const syncFromSupabase = async () => {
      try {
        const [
          { data: ticketRows, error: ticketErr },
          { data: bookingRows, error: bookingErr },
          { data: clubRows, error: clubErr },
        ] = await Promise.all([
          supabase.from('tickets').select('*').order('created_at', { ascending: false }),
          supabase.from('bookings').select('*').order('date', { ascending: true }),
          supabase.from('clubs').select('*').order('name', { ascending: true }),
        ]);

        if (!isMounted) return;

        setState((prev) => ({
          ...prev,
          tickets:
            !ticketErr && Array.isArray(ticketRows) && ticketRows.length > 0
              ? ticketRows.map(mapDbTicket)
              : prev.tickets,
          bookings:
            !bookingErr && Array.isArray(bookingRows) && bookingRows.length > 0
              ? bookingRows.map(mapDbBooking)
              : prev.bookings,
          clubs:
            !clubErr && Array.isArray(clubRows) && clubRows.length > 0
              ? clubRows.map(mapDbClub)
              : prev.clubs,
        }));
      } catch (err) {
        console.warn('CampusFlow: Supabase initial fetch failed, using local data.', err);
      }
    };

    syncFromSupabase();

    try {
      channel = supabase
        .channel('campusflow-realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'tickets' },
          (payload) => {
            if (!isMounted) return;
            if (payload.eventType === 'INSERT' && payload.new) {
              const incoming = mapDbTicket(payload.new);
              setState((prev) => {
                if (prev.tickets.some((t) => t.id === incoming.id)) return prev;
                return { ...prev, tickets: [incoming, ...prev.tickets] };
              });
            } else if (payload.eventType === 'UPDATE' && payload.new) {
              const updated = mapDbTicket(payload.new);
              setState((prev) => ({
                ...prev,
                tickets: prev.tickets.map((t) => (t.id === updated.id ? updated : t)),
              }));
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'bookings' },
          (payload) => {
            if (!isMounted) return;
            if (payload.eventType === 'INSERT' && payload.new) {
              const incoming = mapDbBooking(payload.new);
              setState((prev) => {
                if (prev.bookings.some((b) => b.id === incoming.id)) return prev;
                return { ...prev, bookings: [...prev.bookings, incoming] };
              });
            } else if (payload.eventType === 'UPDATE' && payload.new) {
              const updated = mapDbBooking(payload.new);
              setState((prev) => ({
                ...prev,
                bookings: prev.bookings.map((b) => (b.id === updated.id ? updated : b)),
              }));
            }
          }
        )
        .subscribe();
    } catch (err) {
      console.warn('CampusFlow: Supabase realtime subscription failed.', err);
    }

    return () => {
      isMounted = false;
      if (channel && supabase) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const login = (selectedRole) => {
    if (selectedRole && ['student', 'club_admin', 'faculty_admin'].includes(selectedRole)) {
      setState((prev) => ({ ...prev, role: selectedRole }));
    }
    setHasRealSession(false);
    setIsAuthenticated(true);
  };

  const loginWithCredentials = async (email, password) => {
    if (!supabase) {
      return {
        success: false,
        error: 'Supabase Auth is not configured. Use a demo role below to continue.',
      };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data?.user) {
        return { success: false, error: error?.message || 'Invalid email or password.' };
      }

      let profileRole = 'student';
      let profileName = data.user.email || 'Campus User';

      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, branch, club_name, full_name')
          .eq('id', data.user.id)
          .single();

        if (profile?.role && ['student', 'club_admin', 'faculty_admin'].includes(profile.role)) {
          profileRole = profile.role;
        }
        if (profile?.full_name) {
          profileName = profile.full_name;
        }
      } catch {
        // Fallback to default role if profiles table is not populated
      }

      setState((prev) => ({
        ...prev,
        role: profileRole,
        currentUser: { ...prev.currentUser, id: data.user.id, name: profileName },
      }));
      setHasRealSession(true);
      setIsAuthenticated(true);
      return { success: true };
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to sign in.' };
    }
  };

  const logout = () => {
    setHasRealSession(false);
    setIsAuthenticated(false);
    if (supabase) {
      try {
        supabase.auth.signOut();
      } catch {
        // Ignore signOut errors
      }
    }
  };

  const submitTicket = (payload) => {
    const routing = classifyAndRoute(
      payload?.title,
      payload?.description,
      payload?.location
    );

    const candidateTicket = {
      ...payload,
      department: payload?.department || routing.department,
      priority: payload?.priority || routing.priority,
      slaHours: routing.slaHours,
      slaDeadline: routing.slaDeadline,
    };

    let result = { ticket: null, isDuplicate: false };

    setState((prev) => {
      const duplicate = findDuplicateTicket(candidateTicket, prev.tickets);

      if (duplicate) {
        const nextReportCount = (duplicate.reportCount || 1) + 1;
        const updatedTicket = {
          ...duplicate,
          reportCount: nextReportCount,
          priority: bumpPriorityOnDuplicate(duplicate.priority, nextReportCount),
        };
        result = { ticket: updatedTicket, isDuplicate: true };
        return {
          ...prev,
          tickets: prev.tickets.map((t) =>
            t.id === duplicate.id ? updatedTicket : t
          ),
        };
      }

      const newTicket = {
        id: `TKT-${Date.now().toString().slice(-4)}`,
        title: candidateTicket.title || 'Untitled Issue',
        description: candidateTicket.description || '',
        location: candidateTicket.location || 'Campus',
        department: candidateTicket.department,
        priority: candidateTicket.priority,
        status: 'open',
        reportCount: 1,
        verifications: 0,
        slaHours: candidateTicket.slaHours,
        slaDeadline: candidateTicket.slaDeadline,
        createdAt: new Date().toISOString(),
        reportedBy: prev.currentUser.name,
        photo: payload?.photo || null,
      };
      result = { ticket: newTicket, isDuplicate: false };

      return {
        ...prev,
        tickets: [newTicket, ...prev.tickets],
      };
    });

    if (supabase && result.ticket) {
      try {
        if (result.isDuplicate) {
          supabase
            .from('tickets')
            .update({
              report_count: result.ticket.reportCount,
              priority: result.ticket.priority,
            })
            .eq('id', result.ticket.id);
        } else {
          supabase.from('tickets').insert({
            id: result.ticket.id,
            title: result.ticket.title,
            description: result.ticket.description,
            location: result.ticket.location,
            department: result.ticket.department,
            priority: result.ticket.priority,
            status: result.ticket.status,
            report_count: result.ticket.reportCount,
            verifications: result.ticket.verifications,
            sla_hours: result.ticket.slaHours,
            sla_deadline: result.ticket.slaDeadline,
            created_at: result.ticket.createdAt,
            reported_by: result.ticket.reportedBy,
            photo: result.ticket.photo,
          });
        }
      } catch {
        // Ignore Supabase persistence errors
      }
    }

    return result;
  };

  const verifyTicket = (ticketId) => {
    let nextVerifications = null;
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      if (!target) return prev;
      nextVerifications = (target.verifications || 0) + 1;

      return {
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? { ...t, verifications: nextVerifications, verified: true }
            : t
        ),
      };
    });

    if (supabase && nextVerifications !== null) {
      try {
        supabase
          .from('tickets')
          .update({ verifications: nextVerifications, verified: true })
          .eq('id', ticketId);
      } catch {
        // Ignore Supabase errors
      }
    }
  };

  const resolveTicket = (ticketId) => {
    const resolvedAt = new Date().toISOString();
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      if (!target || target.status === 'resolved') return prev;

      return {
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? { ...t, status: 'resolved', resolvedAt }
            : t
        ),
      };
    });

    if (supabase) {
      try {
        supabase
          .from('tickets')
          .update({ status: 'resolved', resolved_at: resolvedAt })
          .eq('id', ticketId);
      } catch {
        // Ignore Supabase errors
      }
    }
  };

  const bookResource = (payload) => {
    const conflictCheck = checkBookingConflict(payload, state.bookings);
    if (conflictCheck.hasConflict) {
      return {
        success: false,
        ...conflictCheck,
      };
    }

    const roomName = payload.room || payload.resource || 'Campus Room';
    const bookedBy = payload.bookedBy || state.currentUser.name;
    const approvalToken =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `tok-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    const newBooking = {
      id: `bkg-${Date.now()}`,
      room: roomName,
      date: payload.date || new Date().toISOString().slice(0, 10),
      startTime: payload.startTime,
      endTime: payload.endTime,
      purpose: payload.purpose || 'Scheduled Session',
      bookedBy,
      branch: payload.branch || inferBookingBranch(roomName, bookedBy),
      facultyEmail: payload.facultyEmail || 'faculty@campus.edu',
      approvalToken,
      approvalStatus: 'Pending',
      facultyRemark: '',
      decidedAt: null,
      isPublicEvent: Boolean(payload.isPublicEvent),
      eventSummary: payload.eventSummary || '',
      rsvpCount: 0,
    };

    setState((prev) => ({
      ...prev,
      bookings: [...prev.bookings, newBooking],
    }));

    if (supabase) {
      try {
        supabase.from('bookings').insert({
          id: newBooking.id,
          room: newBooking.room,
          date: newBooking.date,
          start_time: newBooking.startTime,
          end_time: newBooking.endTime,
          purpose: newBooking.purpose,
          booked_by: newBooking.bookedBy,
          branch: newBooking.branch,
          faculty_email: newBooking.facultyEmail,
          approval_token: newBooking.approvalToken,
          approval_status: newBooking.approvalStatus,
          is_public_event: newBooking.isPublicEvent,
          event_summary: newBooking.eventSummary,
          rsvp_count: newBooking.rsvpCount,
        });
      } catch {
        // Ignore Supabase errors
      }
    }

    return {
      success: true,
      booking: newBooking,
      hasConflict: false,
      conflictingBooking: null,
      suggestedSlot: null,
    };
  };

  const updateBookingStatus = (bookingId, status, remark = '') => {
    if (state.role !== 'faculty_admin') return;
    if (status !== 'Approved' && status !== 'Rejected') return;
    const decidedAt = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId
          ? { ...b, approvalStatus: status, facultyRemark: remark, decidedAt }
          : b
      ),
    }));

    if (supabase) {
      try {
        supabase
          .from('bookings')
          .update({
            approval_status: status,
            faculty_remark: remark,
            decided_at: decidedAt,
          })
          .eq('id', bookingId);
      } catch {
        // Ignore Supabase errors
      }
    }
  };

  const decideBookingByToken = (bookingId, token, status, remark = '') => {
    if (status !== 'Approved' && status !== 'Rejected') return;
    const decidedAt = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId && b.approvalToken === token && b.approvalStatus === 'Pending'
          ? { ...b, approvalStatus: status, facultyRemark: remark, decidedAt }
          : b
      ),
    }));

    if (supabase) {
      try {
        supabase
          .from('bookings')
          .update({
            approval_status: status,
            faculty_remark: remark,
            decided_at: decidedAt,
          })
          .eq('id', bookingId)
          .eq('approval_token', token);
      } catch {
        // Ignore Supabase errors
      }
    }
  };

  const toggleEventRsvp = (bookingId) => {
    let rsvpedIds = [];
    try {
      rsvpedIds = JSON.parse(localStorage.getItem('campusflow_rsvps') || '[]');
    } catch {
      rsvpedIds = [];
    }
    const alreadyRsvped = rsvpedIds.includes(bookingId);
    const delta = alreadyRsvped ? -1 : 1;
    const nextIds = alreadyRsvped
      ? rsvpedIds.filter((id) => id !== bookingId)
      : [...rsvpedIds, bookingId];
    try {
      localStorage.setItem('campusflow_rsvps', JSON.stringify(nextIds));
    } catch {
      // Ignore storage errors
    }

    let nextCount = 0;
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        nextCount = Math.max(0, (b.rsvpCount || 0) + delta);
        return { ...b, rsvpCount: nextCount };
      }),
    }));

    if (supabase) {
      try {
        supabase.from('bookings').update({ rsvp_count: nextCount }).eq('id', bookingId);
      } catch {
        // Ignore Supabase errors
      }
    }

    return !alreadyRsvped;
  };

  const setRole = (nextRole) => {
    if (!['student', 'club_admin', 'faculty_admin'].includes(nextRole)) return;
    setState((prev) => ({
      ...prev,
      role: nextRole,
    }));
  };

  const toggleRole = () => {
    const order = ['student', 'club_admin', 'faculty_admin'];
    setState((prev) => {
      const idx = order.indexOf(prev.role);
      const next = order[(idx + 1) % order.length];
      return { ...prev, role: next };
    });
  };

  const value = {
    isAuthenticated,
    hasRealSession,
    role: state.role,
    tickets: state.tickets,
    bookings: state.bookings,
    clubs: state.clubs,
    currentUser: state.currentUser,
    rooms: INITIAL_ROOMS,
    campusBlocks: CAMPUS_BLOCKS,
    departments: DEPARTMENTS,
    escalationAuthorities: ESCALATION_AUTHORITIES,
    studentClubs: STUDENT_CLUBS,
    submitTicket,
    verifyTicket,
    resolveTicket,
    bookResource,
    updateBookingStatus,
    decideBookingByToken,
    toggleEventRsvp,
    setRole,
    toggleRole,
    login,
    loginWithCredentials,
    logout,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
