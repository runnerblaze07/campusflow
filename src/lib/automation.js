const DEPARTMENT_RULES = [
  {
    department: 'Electrical',
    keywords: [
      'power',
      'electricity',
      'outage',
      'blackout',
      'short circuit',
      'spark',
      'wire',
      'wiring',
      'switch',
      'socket',
      'ac',
      'air conditioner',
      'fan',
      'light',
      'bulb',
      'fuse',
      'voltage',
    ],
  },
  {
    department: 'IT Support',
    keywords: [
      'wifi',
      'wi-fi',
      'internet',
      'network',
      'lan',
      'ethernet',
      'router',
      'projector',
      'computer',
      'pc',
      'printer',
      'server',
      'portal',
      'login',
      'software',
      'lab system',
    ],
  },
  {
    department: 'Hostel Maintenance',
    keywords: [
      'hostel',
      'dorm',
      'room',
      'water',
      'leak',
      'pipe',
      'plumbing',
      'washroom',
      'bathroom',
      'toilet',
      'shower',
      'door',
      'lock',
      'window',
      'bed',
      'mattress',
      'cleaning',
      'pest',
    ],
  },
  {
    department: 'Mess Committee',
    keywords: [
      'mess',
      'food',
      'canteen',
      'cafeteria',
      'dining',
      'hygiene',
      'breakfast',
      'lunch',
      'dinner',
      'meal',
      'menu',
      'utensil',
      'drinking water',
    ],
  },
  {
    department: 'Academic Admin',
    keywords: [
      'exam',
      'timetable',
      'schedule',
      'classroom',
      'lecture',
      'hall',
      'grade',
      'transcript',
      'attendance',
      'registration',
      'library',
      'lab booking',
      'faculty',
    ],
  },
];

const PRIORITY_RULES = [
  {
    priority: 'Critical',
    slaHours: 2,
    keywords: [
      'fire',
      'smoke',
      'spark',
      'short circuit',
      'flood',
      'gas',
      'emergency',
      'urgent',
      'danger',
      'hazard',
      'blackout',
      'no water',
      'medical',
    ],
  },
  {
    priority: 'High',
    slaHours: 6,
    keywords: [
      'broken',
      'leak',
      'outage',
      'down',
      'not working',
      'failed',
      'lock',
      'security',
      'wifi',
      'projector',
      'ac',
      'spoiled',
    ],
  },
  {
    priority: 'Medium',
    slaHours: 24,
    keywords: [
      'slow',
      'flickering',
      'noisy',
      'clogged',
      'dirty',
      'repair',
      'replace',
      'issue',
      'problem',
      'request',
    ],
  },
];

const PRIORITY_SLA_HOURS = {
  Critical: 2,
  High: 6,
  Medium: 24,
  Low: 48,
};

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'have',
  'has',
  'are',
  'was',
  'were',
  'not',
  'but',
  'near',
  'room',
  'block',
  'floor',
]);

function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

function extractKeywords(text) {
  return normalizeText(text)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
}

/**
 * Auto-assigns department, priority, slaHours, and slaDeadline using keyword rules.
 */
export function classifyAndRoute(title = '', description = '', location = '') {
  const combined = `${normalizeText(title)} ${normalizeText(description)} ${normalizeText(location)}`;

  let department = 'General';
  for (const rule of DEPARTMENT_RULES) {
    if (rule.keywords.some((kw) => combined.includes(kw))) {
      department = rule.department;
      break;
    }
  }

  let priority = 'Low';
  for (const rule of PRIORITY_RULES) {
    if (rule.keywords.some((kw) => combined.includes(kw))) {
      priority = rule.priority;
      break;
    }
  }

  const slaHours = PRIORITY_SLA_HOURS[priority] ?? 48;
  const slaDeadline = new Date(Date.now() + slaHours * 60 * 60 * 1000).toISOString();

  return {
    department,
    priority,
    slaHours,
    slaDeadline,
  };
}

/**
 * Automatically bumps ticket priority when duplicate reportCount reaches >= 5.
 * Medium -> High, High -> Critical.
 */
export function bumpPriorityOnDuplicate(currentPriority, reportCount) {
  if ((reportCount || 1) < 5) return currentPriority;
  if (currentPriority === 'Medium') return 'High';
  if (currentPriority === 'High') return 'Critical';
  return currentPriority;
}

/**
 * Checks open tickets in the same location with matching keywords/category
 * so duplicates can be clustered instead of creating spam.
 */
export function findDuplicateTicket(newTicket, existingTickets = []) {
  if (!newTicket || !Array.isArray(existingTickets)) return null;

  const targetLocation = normalizeText(newTicket.location);
  if (!targetLocation) return null;

  const newKeywords = new Set(
    extractKeywords(`${newTicket.title || ''} ${newTicket.description || ''}`)
  );
  const newDepartment = normalizeText(newTicket.department || newTicket.category);

  for (const ticket of existingTickets) {
    const status = normalizeText(ticket.status);
    if (status === 'resolved' || status === 'closed') continue;

    const ticketLocation = normalizeText(ticket.location);
    if (ticketLocation !== targetLocation) continue;

    const ticketDepartment = normalizeText(ticket.department || ticket.category);
    const sameDepartment = Boolean(newDepartment && ticketDepartment && newDepartment === ticketDepartment);

    const existingKeywords = extractKeywords(`${ticket.title || ''} ${ticket.description || ''}`);
    const overlapCount = existingKeywords.filter((kw) => newKeywords.has(kw)).length;

    if (overlapCount >= 2 || (sameDepartment && overlapCount >= 1)) {
      return ticket;
    }
  }

  return null;
}

function parseTimeToMinutes(timeStr) {
  if (!timeStr) return null;
  if (typeof timeStr === 'string' && /^\d{1,2}:\d{2}$/.test(timeStr.trim())) {
    const [hours, minutes] = timeStr.trim().split(':').map(Number);
    return hours * 60 + minutes;
  }
  const date = new Date(timeStr);
  if (!Number.isNaN(date.getTime())) {
    return date.getHours() * 60 + date.getMinutes();
  }
  return null;
}

function formatMinutesToTime(totalMinutes) {
  const clamped = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/**
 * Detects overlapping time slots for the same room/lab and suggests
 * the next available 1-hour slot.
 */
export function checkBookingConflict(newBooking, existingBookings = []) {
  if (!newBooking || !Array.isArray(existingBookings)) {
    return { hasConflict: false, conflictingBooking: null, suggestedSlot: null };
  }

  const targetRoom = normalizeText(newBooking.room || newBooking.resource);
  const targetDate = normalizeText(newBooking.date);
  const newStart = parseTimeToMinutes(newBooking.startTime);
  const newEnd = parseTimeToMinutes(newBooking.endTime);

  if (!targetRoom || newStart === null || newEnd === null || newEnd <= newStart) {
    return { hasConflict: false, conflictingBooking: null, suggestedSlot: null };
  }

  const sameRoomBookings = existingBookings
    .filter((booking) => {
      const room = normalizeText(booking.room || booking.resource);
      const date = normalizeText(booking.date);
      return room === targetRoom && (!targetDate || !date || date === targetDate);
    })
    .map((booking) => ({
      booking,
      start: parseTimeToMinutes(booking.startTime),
      end: parseTimeToMinutes(booking.endTime),
    }))
    .filter((item) => item.start !== null && item.end !== null)
    .sort((a, b) => a.start - b.start);

  const conflict = sameRoomBookings.find(
    (item) => newStart < item.end && newEnd > item.start
  );

  if (!conflict) {
    return { hasConflict: false, conflictingBooking: null, suggestedSlot: null };
  }

  // Find the next available 1-hour (60-minute) slot starting at or after the conflict ends.
  let candidateStart = Math.max(newStart, conflict.end);
  const duration = 60;

  for (const item of sameRoomBookings) {
    if (candidateStart + duration <= item.start) {
      break;
    }
    if (candidateStart < item.end && candidateStart + duration > item.start) {
      candidateStart = item.end;
    }
  }

  const suggestedSlot = {
    date: newBooking.date || '',
    startTime: formatMinutesToTime(candidateStart),
    endTime: formatMinutesToTime(candidateStart + duration),
  };

  return {
    hasConflict: true,
    conflictingBooking: conflict.booking,
    suggestedSlot,
  };
}
