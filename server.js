require('dotenv').config();
const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const cookieParser = require('cookie-parser');
const path = require('path');
const { pool, init } = require('./db');
const { makeT } = require('./i18n');

const app = express();
app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  store: new pgSession({ pool, tableName: 'session', createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET || 'new-society-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
}));

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.lang = req.cookies && req.cookies.lang === 'en' ? 'en' : 'pt';
  res.locals.t = makeT(res.locals.lang);
  next();
});

app.use('/', require('./routes/main'));
app.use('/', require('./routes/auth'));
app.use('/', require('./routes/contact'));
app.use('/', require('./routes/booking'));
app.use('/', require('./routes/account'));
app.use('/gestao', require('./routes/admin'));
app.use('/api', require('./routes/chatbot'));

app.use((req, res) => {
  res.status(404).render('404', { title: 'Página não encontrada' });
});

const PORT = process.env.PORT || 3000;
init().then(() => {
  app.listen(PORT, () => console.log(`New Society a correr na porta ${PORT}`));
}).catch(err => {
  console.error('Erro ao iniciar DB', err);
  app.listen(PORT, () => console.log(`New Society a correr na porta ${PORT} (sem DB init)`));
});
