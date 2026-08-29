const express = require('express');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const router = express.Router();
const { pool } = require('../db');
const { sendMail } = require('../email');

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

router.get('/gestao/esqueci-password', (req, res) => {
  res.render('forgot-password', { title: 'Recuperar password — New Society', error: null, sent: false });
});

router.post('/gestao/esqueci-password', async (req, res) => {
  const { email } = req.body;
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour
      await pool.query(
        'INSERT INTO password_resets (user_id, token, expires_at) VALUES ($1,$2,$3)',
        [user.id, token, expiresAt]
      );
      const resetUrl = `${process.env.SITE_URL || 'https://new-society.onrender.com'}/gestao/reset/${token}`;
      const mailResult = await sendMail({
        to: user.email,
        subject: 'Repor a tua palavra-passe — New Society',
        title: 'Repor palavra-passe',
        bodyHtml: `Olá ${user.name},\n\nRecebemos um pedido para repor a tua palavra-passe. Se não foste tu, ignora este email.\n\nO link é válido durante 1 hora.`,
        ctaText: 'Repor palavra-passe',
        ctaUrl: resetUrl
      });
      if (!mailResult.sent) {
        console.error('Reset password email não enviado:', mailResult.reason, mailResult.error || '');
      }
    }
    // Always show the same confirmation, whether or not the email exists (avoids leaking which emails are registered)
    res.render('forgot-password', { title: 'Recuperar password — New Society', error: null, sent: true });
  } catch (err) {
    console.error(err);
    res.render('forgot-password', { title: 'Recuperar password — New Society', error: 'Ocorreu um erro. Tenta novamente.', sent: false });
  }
});

router.get('/gestao/reset/:token', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM password_resets WHERE token = $1 AND used = FALSE AND expires_at > NOW()',
      [req.params.token]
    );
    if (!result.rows[0]) {
      return res.render('reset-password', { title: 'Link inválido — New Society', error: 'Este link expirou ou já foi usado. Pede um novo.', token: null });
    }
    res.render('reset-password', { title: 'Nova palavra-passe — New Society', error: null, token: req.params.token });
  } catch (err) {
    console.error(err);
    res.render('reset-password', { title: 'Erro — New Society', error: 'Ocorreu um erro.', token: null });
  }
});

router.post('/gestao/reset/:token', async (req, res) => {
  const { password } = req.body;
  try {
    const result = await pool.query(
      'SELECT * FROM password_resets WHERE token = $1 AND used = FALSE AND expires_at > NOW()',
      [req.params.token]
    );
    const reset = result.rows[0];
    if (!reset) {
      return res.render('reset-password', { title: 'Link inválido — New Society', error: 'Este link expirou ou já foi usado. Pede um novo.', token: null });
    }
    const hash = await bcrypt.hash(password, 10);
    await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hash, reset.user_id]);
    await pool.query('UPDATE password_resets SET used = TRUE WHERE id = $1', [reset.id]);
    res.render('login', { title: 'Entrar — New Society', error: null, resetSuccess: true });
  } catch (err) {
    console.error(err);
    res.render('reset-password', { title: 'Erro — New Society', error: 'Ocorreu um erro. Tenta novamente.', token: req.params.token });
  }
});

module.exports = router;
