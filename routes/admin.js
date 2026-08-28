const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');

router.get('/', requireAdmin, async (req, res) => {
  const leads = await pool.query('SELECT * FROM leads ORDER BY created_at DESC');
  const sites = leads.rows.filter(l => l.interest === 'sites');
  const cartoes = leads.rows.filter(l => l.interest === 'cartoes');
  const geral = leads.rows.filter(l => l.interest !== 'sites' && l.interest !== 'cartoes');
  res.render('admin/dashboard', {
    title: 'Gestão — New Society',
    sites, cartoes, geral,
    total: leads.rows.length
  });
});

router.post('/leads/:id/estado', requireAdmin, async (req, res) => {
  const { status } = req.body;
  await pool.query('UPDATE leads SET status = $1 WHERE id = $2', [status, req.params.id]);
  res.redirect('/gestao');
});

module.exports = router;
