const nodemailer = require('nodemailer');

// Sends over HTTPS (port 443) instead of raw SMTP. Render's free tier blocks
// outbound SMTP entirely (confirmed: even IPv4 SMTP times out) — HTTPS always works.
async function sendViaBrevo({ to, subject, html }) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return null; // not configured, caller falls back

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      sender: { name: 'New Society', email: process.env.SENDER_EMAIL || 'suporte.newsociety@gmail.com' },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      replyTo: { email: process.env.REPLY_TO_EMAIL || 'suporte.newsociety@gmail.com' }
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Brevo ${res.status}: ${errText}`);
  }
  return { sent: true };
}

async function sendViaResend({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null; // not configured, caller falls back

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'New Society <onboarding@resend.dev>',
      to,
      subject,
      html,
      reply_to: process.env.REPLY_TO_EMAIL || 'suporte.newsociety@gmail.com'
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Resend ${res.status}: ${errText}`);
  }
  return { sent: true };
}

function getTransport() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    family: 4,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
}

function baseUrl() {
  return process.env.SITE_URL || 'https://new-society.onrender.com';
}

function wrapTemplate({ title, bodyHtml, ctaText, ctaUrl }) {
  return `
  <div style="background:#050505;padding:40px 16px;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#101012;border:1px solid #232226;border-radius:20px;overflow:hidden;">
      <div style="padding:32px 32px 0;text-align:center;">
        <img src="${baseUrl()}/img/badge.png" alt="New Society" width="64" height="64" style="display:block;margin:0 auto 14px;" />
        <p style="color:#9c9a9f;font-size:11px;letter-spacing:3px;text-transform:uppercase;margin:0 0 24px;">New Society</p>
      </div>
      <div style="padding:0 32px 32px;">
        <h1 style="color:#f2f1f0;font-size:22px;margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;">${title}</h1>
        <div style="color:#c9c8cc;font-size:15px;line-height:1.6;white-space:pre-line;">${bodyHtml}</div>
        ${ctaUrl ? `
        <div style="text-align:center;margin-top:28px;">
          <a href="${ctaUrl}" style="display:inline-block;background:linear-gradient(155deg,#e0ab55,#8a6a34);color:#1a1207;text-decoration:none;font-weight:bold;padding:14px 28px;border-radius:100px;font-size:14px;">${ctaText}</a>
        </div>` : ''}
      </div>
      <div style="border-top:1px solid #232226;padding:20px 32px;text-align:center;">
        <p style="color:#605f64;font-size:12px;margin:0;">Sites e cartões de avaliação Google, feitos à medida em Lisboa.</p>
        <p style="color:#3a3940;font-size:11px;margin:8px 0 0;">© ${new Date().getFullYear()} New Society</p>
      </div>
    </div>
  </div>`;
}

async function sendMail({ to, subject, title, bodyHtml, ctaText, ctaUrl }) {
  const html = wrapTemplate({ title: title || subject, bodyHtml, ctaText, ctaUrl });

  // Prefer Brevo — sender is verified there, so it can send to anyone, not just the account owner.
  try {
    const viaBrevo = await sendViaBrevo({ to, subject, html });
    if (viaBrevo) return viaBrevo;
  } catch (err) {
    console.error('Falha ao enviar email via Brevo:', err.message);
    return { sent: false, reason: 'send_failed', error: err.message };
  }

  // Next, try Resend (sandbox domain only sends to the account owner's own email)
  try {
    const viaResend = await sendViaResend({ to, subject, html });
    if (viaResend) return viaResend;
  } catch (err) {
    console.error('Falha ao enviar email via Resend:', err.message);
    return { sent: false, reason: 'send_failed', error: err.message };
  }

  // Fallback to SMTP (useful outside Render, e.g. running locally)
  const transport = getTransport();
  if (!transport) {
    console.warn('Nenhum serviço de email configurado — definir RESEND_API_KEY (recomendado) ou SMTP_HOST/SMTP_USER/SMTP_PASS.');
    return { sent: false, reason: 'not_configured' };
  }
  try {
    await transport.sendMail({
      from: process.env.EMAIL_FROM || `"New Society" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html
    });
    return { sent: true };
  } catch (err) {
    console.error('Falha ao enviar email via SMTP:', err.message);
    return { sent: false, reason: 'send_failed', error: err.message };
  }
}

module.exports = { sendMail, wrapTemplate };
