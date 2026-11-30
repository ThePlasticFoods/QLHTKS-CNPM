/* ==========================================================================
   server.js - Diem khoi chay Backend: doc .env, kiem tra DB, mo cong
   ========================================================================== */
require('dotenv').config({ quiet: true });

if (!process.env.JWT_SECRET) {
  console.error('Thieu JWT_SECRET trong file .env (copy tu .env.example roi dien vao).');
  process.exit(1);
}

const app = require('./src/app');
const { pool } = require('./src/config/db');

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log(`[DB] Da ket noi PostgreSQL: ${process.env.DB_NAME || 'hotel_db'}`);
  } catch (err) {
    console.error('[DB] Khong ket noi duoc PostgreSQL:', err.message);
    console.error('     Kiem tra DB_HOST / DB_USER / DB_PASSWORD / DB_NAME trong .env va pgAdmin dang chay.');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`[API] Backend dang chay tai http://localhost:${PORT}/api`);
  });
}

start();
