const express = require('express');
const router = express.Router();
const { pool } = require('../db');

function requireLogin(req, res, next) {
  if (req.session.user) return next();
  res.redirect('/gestao/login');
}

router.get('/minha-conta', requireLogin, async (req, res) => {
  const userId = req.session.user.id;
  const orders = await pool.query('SELECT * FROM leads WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
  res.render('minha-conta', {
    title: 'As minhas encomendas — New Society',
    orders: orders.rows
  });
});

router.get('/minhas-marcacoes', requireLogin, async (req, res) => {
  const userId = req.session.user.id;
  const bookings = await pool.query('SELECT * FROM bookings WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
  res.render('minhas-marcacoes', {
    title: 'As minhas marcações — New Society',
    bookings: bookings.rows
  });
});

module.exports = router;
