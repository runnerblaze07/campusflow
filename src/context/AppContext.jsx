import { createContext, useContext, useEffect, useState } from 'react';
import {
  bumpPriorityOnDuplicate,
  checkBookingConflict,
  classifyAndRoute,
  findDuplicateTicket,
} from '../lib/automation';
import {
  CAMPUS_BLOCKS,
  DEPARTMENTS,
  ESCALATION_AUTHORITIES,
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
      approvalStatus: 'Approved',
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
};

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
    };
  } catch {
    return INITIAL_STATE;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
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

  const login = (selectedRole) => {
    if (selectedRole && ['student', 'club_admin', 'faculty_admin'].includes(selectedRole)) {
      setState((prev) => ({ ...prev, role: selectedRole }));
    }
    setIsAuthenticated(true);
  };

  const logout = () => {
    setIsAuthenticated(false);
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

    return result;
  };

  const verifyTicket = (ticketId) => {
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      if (!target) return prev;

      return {
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? { ...t, verifications: (t.verifications || 0) + 1, verified: true }
            : t
        ),
      };
    });
  };

  const resolveTicket = (ticketId) => {
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      if (!target || target.status === 'resolved') return prev;

      return {
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? { ...t, status: 'resolved', resolvedAt: new Date().toISOString() }
            : t
        ),
      };
    });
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
    const newBooking = {
      id: `bkg-${Date.now()}`,
      room: roomName,
      date: payload.date || new Date().toISOString().slice(0, 10),
      startTime: payload.startTime,
      endTime: payload.endTime,
      purpose: payload.purpose || 'Scheduled Session',
      bookedBy,
      branch: payload.branch || inferBookingBranch(roomName, bookedBy),
      approvalStatus: state.role === 'faculty_admin' ? 'Approved' : 'Pending',
    };

    setState((prev) => ({
      ...prev,
      bookings: [...prev.bookings, newBooking],
    }));

    return {
      success: true,
      booking: newBooking,
      hasConflict: false,
      conflictingBooking: null,
      suggestedSlot: null,
    };
  };

  const updateBookingStatus = (bookingId, status) => {
    if (state.role !== 'faculty_admin') return;
    if (status !== 'Approved' && status !== 'Rejected') return;
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, approvalStatus: status } : b
      ),
    }));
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
    role: state.role,
    tickets: state.tickets,
    bookings: state.bookings,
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
    setRole,
    toggleRole,
    login,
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
