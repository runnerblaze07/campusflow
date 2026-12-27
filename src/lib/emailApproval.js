export function buildApprovalUrl(booking, intent = 'approve') {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/?approve=${encodeURIComponent(booking.id)}&token=${encodeURIComponent(
    booking.approvalToken || ''
  )}&intent=${intent}`;
}

export function buildMailtoHref(booking) {
  const approveUrl = buildApprovalUrl(booking, 'approve');
  const subject = encodeURIComponent(
    `[CampusFlow] Venue Approval Required: ${booking.room} (${booking.date})`
  );
  const body = encodeURIComponent(
    `Hello,\n\nPlease review this venue booking request:\n` +
      `• Booking ID: ${booking.id}\n` +
      `• Venue: ${booking.room} (${booking.branch || 'Campus'})\n` +
      `• Requested By: ${booking.bookedBy}\n` +
      `• Date & Time: ${booking.date} (${booking.startTime}–${booking.endTime})\n` +
      `• Purpose: ${booking.purpose}\n\n` +
      `Review & Approve/Reject here:\n${approveUrl}\n`
  );
  return `mailto:${encodeURIComponent(booking.facultyEmail || '')}?subject=${subject}&body=${body}`;
}

export async function dispatchApprovalEmail(booking) {
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const response = await fetch('/api/send-approval', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingId: booking.id,
        room: booking.room,
        branch: booking.branch,
        date: booking.date,
        startTime: booking.startTime,
        endTime: booking.endTime,
        purpose: booking.purpose,
        bookedBy: booking.bookedBy,
        facultyEmail: booking.facultyEmail,
        approvalToken: booking.approvalToken,
        origin,
      }),
    });

    if (!response.ok) {
      return { sent: false, fallback: true };
    }

    return { sent: true, fallback: false };
  } catch {
    return { sent: false, fallback: true };
  }
}
