import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpUser || !smtpPass) {
    return res.status(503).json({
      error: 'SMTP credentials not configured',
      fallbackRequired: true,
    });
  }

  try {
    const {
      bookingId,
      room,
      branch,
      date,
      startTime,
      endTime,
      purpose,
      bookedBy,
      facultyEmail,
      approvalToken,
      origin,
    } = req.body || {};

    if (!facultyEmail || !bookingId || !approvalToken) {
      return res.status(400).json({ error: 'Missing required booking approval fields' });
    }

    const baseUrl = origin || 'http://localhost:5173';
    const approveUrl = `${baseUrl}/?approve=${encodeURIComponent(bookingId)}&token=${encodeURIComponent(approvalToken)}&intent=approve`;
    const rejectUrl = `${baseUrl}/?approve=${encodeURIComponent(bookingId)}&token=${encodeURIComponent(approvalToken)}&intent=reject`;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #FAF6EF; color: #2E2925; border: 1px solid #E6D8C5; border-radius: 16px;">
        <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #2F6662; font-weight: 600; margin: 0 0 8px;">CampusFlow · Venue Approval Request</p>
        <h2 style="margin: 0 0 16px; font-size: 20px; color: #2E2925;">${room} (${branch || 'Campus'})</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px;">
          <tr><td style="padding: 6px 0; color: #73685E;">Booking ID</td><td style="padding: 6px 0; font-weight: 600;">${bookingId}</td></tr>
          <tr><td style="padding: 6px 0; color: #73685E;">Requested By</td><td style="padding: 6px 0; font-weight: 600;">${bookedBy}</td></tr>
          <tr><td style="padding: 6px 0; color: #73685E;">Date & Time</td><td style="padding: 6px 0; font-weight: 600;">${date} · ${startTime}–${endTime}</td></tr>
          <tr><td style="padding: 6px 0; color: #73685E;">Purpose</td><td style="padding: 6px 0;">${purpose || 'Scheduled Session'}</td></tr>
        </table>
        <div style="display: flex; gap: 12px;">
          <a href="${approveUrl}" style="display: inline-block; padding: 10px 20px; background: #2F6662; color: #FAF6EF; text-decoration: none; border-radius: 999px; font-weight: 600; font-size: 13px;">Approve Venue</a>
          <a href="${rejectUrl}" style="display: inline-block; padding: 10px 20px; background: #FFFFFF; color: #B95248; border: 1px solid #B95248; text-decoration: none; border-radius: 999px; font-weight: 600; font-size: 13px;">Reject Request</a>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"CampusFlow Operations" <${smtpUser}>`,
      to: facultyEmail,
      subject: `[CampusFlow] Venue Approval Required: ${room} (${date})`,
      html,
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({
      error: err?.message || 'Failed to send approval email',
      fallbackRequired: true,
    });
  }
}
