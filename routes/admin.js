const express = require('express');
const router = express.Router();
const net = require('net');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { sendMail } = require('../email');

// Temporary diagnostic route — tests raw TCP reachability to common SMTP ports
// from inside Render's network, without needing shell access.
router.get('/email-test', requireAdmin, async (req, res) => {
  function testPort(host, port) {
    return new Promise(resolve => {
      const start = Date.now();
      const socket = net.connect(port, host);
      const finish = (result) => {
        socket.destroy();
        resolve({ host, port, ms: Date.now() - start, ...result });
      };
      socket.setTimeout(8000);
      socket.on('connect', () => finish({ ok: true }));
      socket.on('timeout', () => finish({ ok: false, error: 'timeout' }));
      socket.on('error', (e) => finish({ ok: false, error: e.message }));
    });
  }

  const results = await Promise.all([
    testPort('smtp.gmail.com', 587),
    testPort('smtp.gmail.com', 465),
    testPort('api.resend.com', 443)
  ]);

  res.send(`<pre style="background:#111;color:#0f0;padding:20px;font-size:14px;">${JSON.stringify(results, null, 2)}</pre>`);
});

router.get('/', requireAdmin, async (req, res) => {
  const leads = await pool.query('SELECT * FROM leads ORDER BY created_at DESC');
  const sites = leads.rows.filter(l => l.interest === 'sites');
  const cartoes = leads.rows.filter(l => l.interest === 'cartoes');
  const geral = leads.rows.filter(l => l.interest !== 'sites' && l.interest !== 'cartoes');
  const bookingsCount = await pool.query('SELECT COUNT(*) FROM bookings');
  const usersCount = await pool.query('SELECT COUNT(*) FROM users');
  res.render('admin/dashboard', {
    title: 'Gestão — New Society',
    activeTab: 'pedidos',
    sites, cartoes, geral,
    total: leads.rows.length,
    bookingsTotal: bookingsCount.rows[0].count,
    usersTotal: usersCount.rows[0].count
  });
});

router.post('/leads/:id/estado', requireAdmin, async (req, res) => {
  const { status } = req.body;
  await pool.query('UPDATE leads SET status = $1 WHERE id = $2', [status, req.params.id]);
  res.redirect('/gestao');
});

// ---------- Bookings (marcações) ----------
router.get('/marcacoes', requireAdmin, async (req, res) => {
  const bookings = await pool.query('SELECT * FROM bookings ORDER BY created_at DESC');
  res.render('admin/marcacoes', { title: 'Marcações — Gestão New Society', bookings: bookings.rows, activeTab: 'marcacoes' });
});

router.post('/marcacoes/:id/estado', requireAdmin, async (req, res) => {
  const { status } = req.body;
  await pool.query('UPDATE bookings SET status = $1 WHERE id = $2', [status, req.params.id]);
  res.redirect('/gestao/marcacoes');
});

// ---------- Prices (preços) ----------
router.get('/precos', requireAdmin, async (req, res) => {
  const prices = await pool.query('SELECT * FROM prices ORDER BY service, sort_order');
  res.render('admin/precos', { title: 'Preços — Gestão New Society', prices: prices.rows, activeTab: 'precos' });
});

router.post('/precos/novo', requireAdmin, async (req, res) => {
  const { service, name, price, description, sort_order } = req.body;
  await pool.query(
    'INSERT INTO prices (service, name, price, description, sort_order) VALUES ($1,$2,$3,$4,$5)',
    [service, name, price, description || null, parseInt(sort_order, 10) || 0]
  );
  res.redirect('/gestao/precos');
});

router.post('/precos/:id/editar', requireAdmin, async (req, res) => {
  const { service, name, price, description, sort_order } = req.body;
  await pool.query(
    'UPDATE prices SET service=$1, name=$2, price=$3, description=$4, sort_order=$5 WHERE id=$6',
    [service, name, price, description || null, parseInt(sort_order, 10) || 0, req.params.id]
  );
  res.redirect('/gestao/precos');
});

router.post('/precos/:id/apagar', requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM prices WHERE id = $1', [req.params.id]);
  res.redirect('/gestao/precos');
});

// ---------- Hours (horários) ----------
router.get('/horarios', requireAdmin, async (req, res) => {
  const hours = await pool.query('SELECT * FROM hours ORDER BY sort_order');
  res.render('admin/horarios', { title: 'Horários — Gestão New Society', hours: hours.rows, activeTab: 'horarios' });
});

router.post('/horarios/:id/editar', requireAdmin, async (req, res) => {
  const { open_time, close_time, closed } = req.body;
  await pool.query(
    'UPDATE hours SET open_time=$1, close_time=$2, closed=$3 WHERE id=$4',
    [open_time || null, close_time || null, closed === 'on', req.params.id]
  );
  res.redirect('/gestao/horarios');
});

// ---------- Portfolio (trabalhos realizados) ----------
router.get('/trabalhos', requireAdmin, async (req, res) => {
  const items = await pool.query('SELECT * FROM portfolio ORDER BY sort_order DESC, created_at DESC');
  res.render('admin/trabalhos', { title: 'Trabalhos — Gestão New Society', items: items.rows, activeTab: 'trabalhos' });
});

router.post('/trabalhos/novo', requireAdmin, async (req, res) => {
  const { title, category, description, image_url, link_url, sort_order } = req.body;
  await pool.query(
    'INSERT INTO portfolio (title, category, description, image_url, link_url, sort_order) VALUES ($1,$2,$3,$4,$5,$6)',
    [title, category || null, description || null, image_url || null, link_url || null, parseInt(sort_order, 10) || 0]
  );
  res.redirect('/gestao/trabalhos');
});

router.post('/trabalhos/:id/editar', requireAdmin, async (req, res) => {
  const { title, category, description, image_url, link_url, sort_order } = req.body;
  await pool.query(
    'UPDATE portfolio SET title=$1, category=$2, description=$3, image_url=$4, link_url=$5, sort_order=$6 WHERE id=$7',
    [title, category || null, description || null, image_url || null, link_url || null, parseInt(sort_order, 10) || 0, req.params.id]
  );
  res.redirect('/gestao/trabalhos');
});

router.post('/trabalhos/:id/apagar', requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM portfolio WHERE id = $1', [req.params.id]);
  res.redirect('/gestao/trabalhos');
});

// ---------- Email broadcast ----------
router.get('/email', requireAdmin, async (req, res) => {  const settings = await pool.query('SELECT * FROM email_settings WHERE id = 1');
  const usersCount = await pool.query('SELECT COUNT(*) FROM users');
  res.render('admin/email', {
    title: 'Enviar email — Gestão New Society',
    activeTab: 'email',
    settings: settings.rows[0],
    usersTotal: usersCount.rows[0].count,
    sentInfo: null
  });
});

router.post('/email', requireAdmin, async (req, res) => {
  const { subject, body } = req.body;
  try {
    await pool.query('UPDATE email_settings SET subject=$1, body=$2 WHERE id=1', [subject, body]);

    const usersResult = await pool.query('SELECT email, name FROM users');
    let sentCount = 0;
    let failReason = null;
    for (const u of usersResult.rows) {
      const result = await sendMail({
        to: u.email,
        subject,
        title: subject,
        bodyHtml: body
      });
      if (!result.sent) { failReason = result; break; }
      sentCount++;
    }

    const settings = await pool.query('SELECT * FROM email_settings WHERE id = 1');
    let message = null;
    if (failReason) {
      message = failReason.reason === 'smtp_not_configured'
        ? 'O envio de email ainda não está configurado (faltam as variáveis SMTP no servidor). O texto ficou guardado.'
        : `Não foi possível enviar (${failReason.error || 'erro desconhecido'}). Verifica as credenciais SMTP no Render. O texto ficou guardado.`;
    }
    res.render('admin/email', {
      title: 'Enviar email — Gestão New Society',
      activeTab: 'email',
      settings: settings.rows[0],
      usersTotal: usersResult.rows.length,
      sentInfo: failReason ? { ok: false, message } : { ok: true, count: sentCount }
    });
  } catch (err) {
    console.error(err);
    const settings = await pool.query('SELECT * FROM email_settings WHERE id = 1');
    const usersCount = await pool.query('SELECT COUNT(*) FROM users');
    res.render('admin/email', {
      title: 'Enviar email — Gestão New Society',
      activeTab: 'email',
      settings: settings.rows[0],
      usersTotal: usersCount.rows[0].count,
      sentInfo: { ok: false, message: 'Ocorreu um erro ao enviar.' }
    });
  }
});

module.exports = router;
