import { jsPDF } from 'jspdf';

/**
 * Exports a formatted PDF summary of open/resolved tickets, SLA status,
 * room utilization, and top hostel/student efficiency rankings.
 */
export function generateCampusReport(tickets = [], bookings = [], leaderboard = []) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = 48;

  const ensureSpace = (needed = 24) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      y = 48;
    }
  };

  const addSectionTitle = (title) => {
    ensureSpace(36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text('CampusFlow Operations Report', margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, y);
  y += 26;

  // 1. Ticket & SLA Summary
  const openTickets = tickets.filter((t) => String(t.status).toLowerCase() !== 'resolved');
  const resolvedTickets = tickets.filter((t) => String(t.status).toLowerCase() === 'resolved');
  const now = Date.now();
  const slaBreached = openTickets.filter(
    (t) => t.slaDeadline && new Date(t.slaDeadline).getTime() < now
  ).length;
  const slaOnTrack = openTickets.length - slaBreached;

  addSectionTitle('1. Ticket & SLA Summary');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(51, 65, 85);

  const summaryLines = [
    `Total Tickets: ${tickets.length}   |   Open: ${openTickets.length}   |   Resolved: ${resolvedTickets.length}`,
    `SLA Status (Open): ${slaOnTrack} On Track   |   ${slaBreached} Breached`,
  ];
  for (const line of summaryLines) {
    ensureSpace(16);
    doc.text(line, margin, y);
    y += 16;
  }
  y += 6;

  tickets.slice(0, 10).forEach((ticket, idx) => {
    ensureSpace(16);
    const status = String(ticket.status || 'open').toUpperCase();
    const reports = ticket.reportCount ?? 1;
    const line = `${idx + 1}. [${status}] ${ticket.title || 'Untitled'} — ${ticket.department || 'General'} (${ticket.priority || 'Low'}, ${reports}x reports)`;
    doc.setFontSize(9.5);
    doc.text(line.slice(0, 95), margin + 8, y);
    y += 14;
  });
  y += 12;

  // 2. Room Utilization
  addSectionTitle('2. Room & Lab Utilization');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Total Scheduled Bookings: ${bookings.length}`, margin, y);
  y += 16;

  if (bookings.length === 0) {
    doc.setFontSize(9.5);
    doc.text('No room bookings recorded.', margin + 8, y);
    y += 14;
  } else {
    bookings.slice(0, 10).forEach((booking, idx) => {
      ensureSpace(16);
      const room = booking.room || booking.resource || 'Room';
      const slot = `${booking.date || 'TBD'} ${booking.startTime || ''}-${booking.endTime || ''}`.trim();
      const owner = booking.bookedBy || 'Campus User';
      doc.setFontSize(9.5);
      doc.text(`${idx + 1}. ${room} | ${slot} | ${booking.purpose || 'Session'} (${owner})`.slice(0, 95), margin + 8, y);
      y += 14;
    });
  }
  y += 12;

  // 3. Top Hostel & Student Efficiency Rankings
  addSectionTitle('3. Top Hostel & Student Efficiency Rankings');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);

  const sortedBoard = [...leaderboard].sort((a, b) => (b.xp ?? 0) - (a.xp ?? 0));
  if (sortedBoard.length === 0) {
    doc.text('No leaderboard entries available.', margin + 8, y);
    y += 14;
  } else {
    sortedBoard.slice(0, 10).forEach((entry, idx) => {
      ensureSpace(16);
      const hostel = entry.hostel ? ` (${entry.hostel})` : '';
      const resolved = entry.resolvedCount != null ? ` | Resolved: ${entry.resolvedCount}` : '';
      doc.text(
        `#${idx + 1} ${entry.name || 'Student'}${hostel} — ${entry.xp ?? 0} XP${resolved}`,
        margin + 8,
        y
      );
      y += 15;
    });
  }

  doc.save('campusflow-report.pdf');
  return doc;
}
