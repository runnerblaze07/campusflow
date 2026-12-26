import { createContext, useContext, useEffect, useState } from 'react';
import {
  checkBookingConflict,
  classifyAndRoute,
  findDuplicateTicket,
} from '../lib/automation';

const STORAGE_KEY = 'campusflow_state_v1';

const INITIAL_STATE = {
  role: 'student',
  currentUser: {
    id: 'stu-1',
    name: 'Aarav Sharma',
    hostel: 'Hostel H3',
    xp: 120,
  },
  tickets: [
    {
      id: 'tkt-101',
      title: 'Wi-Fi router down on 2nd floor',
      description: 'No internet connectivity in the east wing study lounge.',
      location: 'Hostel H3 - 2nd Floor',
      department: 'IT Support',
      priority: 'High',
      status: 'open',
      reportCount: 3,
      verifications: 2,
      slaHours: 6,
      slaDeadline: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      reportedBy: 'Aarav Sharma',
    },
    {
      id: 'tkt-102',
      title: 'Water pipe leak near washroom',
      description: 'Continuous water leakage flooding the corridor.',
      location: 'Hostel H1 - Ground Floor',
      department: 'Hostel Maintenance',
      priority: 'High',
      status: 'open',
      reportCount: 2,
      verifications: 1,
      slaHours: 6,
      slaDeadline: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
      reportedBy: 'Priya Nair',
    },
    {
      id: 'tkt-103',
      title: 'Projector flickering in Lecture Hall 2',
      description: 'Display cuts out every few minutes during lectures.',
      location: 'Academic Block - LH2',
      department: 'IT Support',
      priority: 'Medium',
      status: 'resolved',
      reportCount: 1,
      verifications: 1,
      slaHours: 24,
      slaDeadline: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
      resolvedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      reportedBy: 'Rohan Verma',
    },
  ],
  bookings: [
    {
      id: 'bkg-201',
      room: 'Robotics Lab 101',
      date: new Date().toISOString().slice(0, 10),
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Autonomous Drone Testing',
      bookedBy: 'Aarav Sharma',
    },
    {
      id: 'bkg-202',
      room: 'Seminar Hall B',
      date: new Date().toISOString().slice(0, 10),
      startTime: '14:00',
      endTime: '15:30',
      purpose: 'AI Club Workshop',
      bookedBy: 'Priya Nair',
    },
  ],
  leaderboard: [
    { id: 'stu-1', name: 'Aarav Sharma', hostel: 'Hostel H3', xp: 120, resolvedCount: 4 },
    { id: 'stu-2', name: 'Priya Nair', hostel: 'Hostel H1', xp: 155, resolvedCount: 6 },
    { id: 'stu-3', name: 'Rohan Verma', hostel: 'Hostel H2', xp: 95, resolvedCount: 3 },
  ],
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
      leaderboard: Array.isArray(parsed.leaderboard)
        ? parsed.leaderboard
        : INITIAL_STATE.leaderboard,
    };
  } catch {
    return INITIAL_STATE;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, setState] = useState(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const awardUserXp = (prevState, xpDelta, resolvedDelta = 0) => {
    const updatedUser = {
      ...prevState.currentUser,
      xp: (prevState.currentUser.xp || 0) + xpDelta,
    };

    const existsInBoard = prevState.leaderboard.some(
      (entry) => entry.id === updatedUser.id || entry.name === updatedUser.name
    );

    const updatedLeaderboard = existsInBoard
      ? prevState.leaderboard.map((entry) =>
          entry.id === updatedUser.id || entry.name === updatedUser.name
            ? {
                ...entry,
                xp: (entry.xp || 0) + xpDelta,
                resolvedCount: (entry.resolvedCount || 0) + resolvedDelta,
              }
            : entry
        )
      : [
          ...prevState.leaderboard,
          {
            id: updatedUser.id,
            name: updatedUser.name,
            hostel: updatedUser.hostel,
            xp: updatedUser.xp,
            resolvedCount: resolvedDelta,
          },
        ];

    return { updatedUser, updatedLeaderboard };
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
      const { updatedUser, updatedLeaderboard } = awardUserXp(prev, 25);

      if (duplicate) {
        const updatedTicket = {
          ...duplicate,
          reportCount: (duplicate.reportCount || 1) + 1,
        };
        result = { ticket: updatedTicket, isDuplicate: true };
        return {
          ...prev,
          currentUser: updatedUser,
          leaderboard: updatedLeaderboard,
          tickets: prev.tickets.map((t) =>
            t.id === duplicate.id ? updatedTicket : t
          ),
        };
      }

      const newTicket = {
        id: `tkt-${Date.now()}`,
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
      };
      result = { ticket: newTicket, isDuplicate: false };

      return {
        ...prev,
        currentUser: updatedUser,
        leaderboard: updatedLeaderboard,
        tickets: [newTicket, ...prev.tickets],
      };
    });

    return result;
  };

  const verifyTicket = (ticketId) => {
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      if (!target) return prev;

      const { updatedUser, updatedLeaderboard } = awardUserXp(prev, 15);
      return {
        ...prev,
        currentUser: updatedUser,
        leaderboard: updatedLeaderboard,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? { ...t, verifications: (t.verifications || 0) + 1 }
            : t
        ),
      };
    });
  };

  const resolveTicket = (ticketId) => {
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      if (!target || target.status === 'resolved') return prev;

      const { updatedUser, updatedLeaderboard } = awardUserXp(prev, 10, 1);
      return {
        ...prev,
        currentUser: updatedUser,
        leaderboard: updatedLeaderboard,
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

    const newBooking = {
      id: `bkg-${Date.now()}`,
      room: payload.room || payload.resource || 'Campus Room',
      date: payload.date || new Date().toISOString().slice(0, 10),
      startTime: payload.startTime,
      endTime: payload.endTime,
      purpose: payload.purpose || 'Study Session',
      bookedBy: payload.bookedBy || state.currentUser.name,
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

  const toggleRole = () => {
    setState((prev) => ({
      ...prev,
      role: prev.role === 'student' ? 'admin' : 'student',
    }));
  };

  const value = {
    role: state.role,
    tickets: state.tickets,
    bookings: state.bookings,
    leaderboard: state.leaderboard,
    currentUser: state.currentUser,
    submitTicket,
    verifyTicket,
    resolveTicket,
    bookResource,
    toggleRole,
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
