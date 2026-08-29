const express = require('express');
const router = express.Router();
const { pool } = require('../db');

router.post('/contacto', async (req, res) => {
  const { name, email, phone, interest, message } = req.body;
  try {
    const userId = req.session.user ? req.session.user.id : null;
    await pool.query(
      'INSERT INTO leads (user_id, name, email, phone, interest, message) VALUES ($1,$2,$3,$4,$5,$6)',
      [userId, name, email, phone || null, interest || 'geral', message || null]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Erro ao guardar pedido' });
  }
});

module.exports = router;
