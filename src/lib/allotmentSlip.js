/**
 * Generates an official 1-page CampusFlow Venue Allotment Slip PDF
 * with a scannable QR verification code using dynamic imports.
 */
export async function generateAllotmentSlip(booking) {
  if (!booking) return null;

  const [{ jsPDF }, QRCode] = await Promise.all([
    import('jspdf'),
    import('qrcode'),
  ]);

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;

  // Header
  doc.setFillColor(47, 102, 98);
  doc.rect(0, 0, pageWidth, 84, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(250, 246, 239);
  doc.text('CampusFlow · Official Venue Allotment Slip', margin, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Verified Faculty-Approved Resource Allocation', margin, 66);

  let y = 128;

  // Approved Stamp
  doc.setDrawColor(47, 102, 98);
  doc.setLineWidth(1.5);
  doc.roundedRect(pageWidth - margin - 130, 106, 130, 34, 6, 6);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(47, 102, 98);
  doc.text('OFFICIAL APPROVED', pageWidth - margin - 65, 127, { align: 'center' });

  const rows = [
    ['Booking Reference ID', booking.id || '—'],
    ['Club / Organization', booking.bookedBy || '—'],
    ['Venue / Hall', booking.room || '—'],
    ['Assigned Branch', booking.branch || 'Campus'],
    ['Date & Time Window', `${booking.date || '—'} · ${booking.startTime || ''}–${booking.endTime || ''}`],
    ['Purpose', booking.purpose || 'Scheduled Session'],
    ['Approving Faculty Email', booking.facultyEmail || 'faculty@campus.edu'],
    ['Decision Timestamp', booking.decidedAt ? new Date(booking.decidedAt).toLocaleString() : new Date().toLocaleString()],
    ['Faculty Remark', booking.facultyRemark || 'Approved for scheduled slot.'],
  ];

  rows.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(115, 104, 94);
    doc.text(label.toUpperCase(), margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(46, 41, 37);
    doc.text(String(value).slice(0, 68), margin + 175, y);

    doc.setDrawColor(230, 216, 197);
    doc.setLineWidth(0.5);
    doc.line(margin, y + 10, pageWidth - margin, y + 10);
    y += 30;
  });

  // QR Verification Code
  const verifyPayload = JSON.stringify({
    id: booking.id,
    room: booking.room,
    date: booking.date,
    slot: `${booking.startTime}-${booking.endTime}`,
    status: booking.approvalStatus,
  });

  const qrDataUrl = await QRCode.toDataURL(verifyPayload, {
    width: 120,
    margin: 1,
    color: { dark: '#2E2925', light: '#FAF6EF' },
  });

  y += 16;
  doc.addImage(qrDataUrl, 'PNG', margin, y, 96, 96);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(46, 41, 37);
  doc.text('Scan to Verify Allotment', margin + 112, y + 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(115, 104, 94);
  doc.text(`Ref: ${booking.id} · Present this slip at venue entry.`, margin + 112, y + 54);

  doc.save(`campusflow-allotment-${booking.id}.pdf`);
  return doc;
}
