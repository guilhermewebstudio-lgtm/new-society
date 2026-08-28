const express = require('express');
const bcrypt = require('bcrypt');
const router = express.Router();
const { pool } = require('../db');

router.get('/gestao/login', (req, res) => {
  res.render('login', { title: 'Entrar — New Society', error: null });
});

router.post('/gestao/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.render('login', { title: 'Entrar — New Society', error: 'Credenciais inválidas' });
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    if (adminEmail && user.email === adminEmail && !user.is_admin) {
      await pool.query('UPDATE users SET is_admin = TRUE WHERE id = $1', [user.id]);
      user.is_admin = true;
    }

    req.session.user = { id: user.id, name: user.name, email: user.email, is_admin: user.is_admin };
    res.redirect(user.is_admin ? '/gestao' : '/');
  } catch (err) {
    console.error(err);
    res.render('login', { title: 'Entrar — New Society', error: 'Erro ao entrar' });
  }
});

router.get('/gestao/registar', (req, res) => {
  res.render('register', { title: 'Criar conta — New Society', error: null });
});

router.post('/gestao/registar', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password) VALUES ($1,$2,$3) RETURNING *',
      [name, email, hash]
    );
    const user = result.rows[0];

    const adminEmail = process.env.ADMIN_EMAIL;
    if (adminEmail && user.email === adminEmail) {
      await pool.query('UPDATE users SET is_admin = TRUE WHERE id = $1', [user.id]);
      user.is_admin = true;
    }

    req.session.user = { id: user.id, name: user.name, email: user.email, is_admin: user.is_admin };
    res.redirect(user.is_admin ? '/gestao' : '/');
  } catch (err) {
    console.error(err);
    res.render('register', { title: 'Criar conta — New Society', error: 'Não foi possível criar a conta (email já existe?)' });
  }
});

router.get('/gestao/sair', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

module.exports = router;
