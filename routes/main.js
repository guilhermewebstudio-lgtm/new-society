const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.render('home', { title: 'New Society' });
});

router.get('/sites', (req, res) => {
  res.render('sites', { title: 'Sites — New Society' });
});

router.get('/cartoes', (req, res) => {
  res.render('cartoes', { title: 'Cartões Google — New Society' });
});

module.exports = router;
