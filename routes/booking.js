const express = require('express');
const router = express.Router();
const { pool } = require('../db');

router.post('/marcacoes', async (req, res) => {
  const { name, email, phone, service, preferred_date, preferred_time, notes } = req.body;
  try {
    const userId = req.session.user ? req.session.user.id : null;
    await pool.query(
      `INSERT INTO bookings (user_id, name, email, phone, service, preferred_date, preferred_time, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [userId, name, email, phone || null, service || 'geral', preferred_date || null, preferred_time || null, notes || null]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Erro ao guardar marcação' });
  }
});

module.exports = router;
