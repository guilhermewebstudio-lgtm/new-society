const nodemailer = require('nodemailer');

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
    // Render's network only has outbound IPv4 — without this, Node sometimes tries
    // the SMTP host's IPv6 address first, gets ENETUNREACH, then hangs until timeout.
    family: 4,
    // Without these, a network hiccup makes the request hang forever instead of failing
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
  const transport = getTransport();
  if (!transport) {
    console.warn('SMTP não configurado — email não enviado (definir SMTP_HOST, SMTP_USER, SMTP_PASS nas variáveis de ambiente).');
    return { sent: false, reason: 'smtp_not_configured' };
  }
  const html = wrapTemplate({ title: title || subject, bodyHtml, ctaText, ctaUrl });
  try {
    await transport.sendMail({
      from: process.env.EMAIL_FROM || `"New Society" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html
    });
    return { sent: true };
  } catch (err) {
    console.error('Falha ao enviar email:', err.message);
    return { sent: false, reason: 'send_failed', error: err.message };
  }
}

module.exports = { sendMail, wrapTemplate };
