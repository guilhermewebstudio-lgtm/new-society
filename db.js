const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      is_admin BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS leads (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      interest TEXT NOT NULL,
      message TEXT,
      status TEXT DEFAULT 'novo',
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
  await pool.query(`ALTER TABLE leads ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      service TEXT NOT NULL,
      preferred_date DATE,
      preferred_time TEXT,
      notes TEXT,
      status TEXT DEFAULT 'pendente',
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS prices (
      id SERIAL PRIMARY KEY,
      service TEXT NOT NULL,
      name TEXT NOT NULL,
      price TEXT NOT NULL,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS hours (
      id SERIAL PRIMARY KEY,
      day_label TEXT NOT NULL,
      open_time TEXT,
      close_time TEXT,
      closed BOOLEAN DEFAULT FALSE,
      sort_order INTEGER DEFAULT 0
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolio (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT,
      description TEXT,
      image_url TEXT,
      link_url TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      token TEXT UNIQUE NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      used BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS email_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      subject TEXT,
      body TEXT,
      CONSTRAINT single_row CHECK (id = 1)
    );
  `);

  // Seed sensible defaults only if tables are empty
  const priceCount = await pool.query('SELECT COUNT(*) FROM prices');
  if (parseInt(priceCount.rows[0].count) === 0) {
    await pool.query(`
      INSERT INTO prices (service, name, price, description, sort_order) VALUES
      ('sites', 'Site essencial', '€490', 'Site institucional de uma página, design à medida, alojamento incluído no 1º ano.', 1),
      ('sites', 'Site completo', '€890', 'Várias páginas, painel de gestão de conteúdo, formulários e SEO base.', 2),
      ('sites', 'Site à medida', 'Sob consulta', 'Funcionalidades avançadas: marcações, pagamentos, área de cliente.', 3),
      ('cartoes', 'Cartão individual', '€25', 'Um cartão NFC/QR personalizado, configurado e pronto a usar.', 1),
      ('cartoes', 'Pack 3 cartões', '€60', 'Três cartões para diferentes pontos do teu espaço.', 2),
      ('cartoes', 'Pack negócio', '€95', 'Cinco cartões + suporte de balcão incluído.', 3)
    `);
  }

  const hoursCount = await pool.query('SELECT COUNT(*) FROM hours');
  if (parseInt(hoursCount.rows[0].count) === 0) {
    await pool.query(`
      INSERT INTO hours (day_label, open_time, close_time, closed, sort_order) VALUES
      ('Segunda a Sexta', '09:00', '19:00', false, 1),
      ('Sábado', '10:00', '14:00', false, 2),
      ('Domingo', null, null, true, 3)
    `);
  }

  const emailCount = await pool.query('SELECT COUNT(*) FROM email_settings');
  if (parseInt(emailCount.rows[0].count) === 0) {
    await pool.query(`
      INSERT INTO email_settings (id, subject, body) VALUES (1, $1, $2)
    `, [
      'Novidades da New Society',
      'Olá!\n\nTemos novidades para partilhar contigo.\n\nEscreve aqui a tua mensagem.\n\nAté já,\nEquipa New Society'
    ]);
  }
}

module.exports = { pool, init };
