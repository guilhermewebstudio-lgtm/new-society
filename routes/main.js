const express = require('express');
const router = express.Router();
const { pool } = require('../db');

router.get('/', (req, res) => {
  res.render('home', { title: 'New Society' });
});

router.get('/sites', (req, res) => {
  res.render('sites', { title: 'Sites — New Society' });
});

router.get('/cartoes', (req, res) => {
  res.render('cartoes', { title: 'Cartões Google — New Society' });
});

router.get('/precos', async (req, res) => {
  const prices = await pool.query('SELECT * FROM prices ORDER BY service, sort_order');
  const hours = await pool.query('SELECT * FROM hours ORDER BY sort_order');
  res.render('precos', {
    title: 'Preços e horários — New Society',
    prices: prices.rows,
    hours: hours.rows
  });
});

router.get('/trabalhos', async (req, res) => {
  const items = await pool.query('SELECT * FROM portfolio ORDER BY sort_order DESC, created_at DESC');
  res.render('trabalhos', { title: 'Trabalhos realizados — New Society', items: items.rows });
});

router.get('/marcar', (req, res) => {
  res.render('marcar', { title: 'Marcar reunião — New Society' });
});

router.get('/idioma', (req, res) => {
  const lang = req.query.lang === 'en' ? 'en' : 'pt';
  res.cookie('lang', lang, { maxAge: 1000 * 60 * 60 * 24 * 365, sameSite: 'lax' });
  const back = req.get('Referer') || '/';
  res.redirect(back);
});

module.exports = router;
