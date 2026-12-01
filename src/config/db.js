/* ==========================================================================
   src/config/db.js - Ket noi PostgreSQL bang thu vien pg (connection pool)
   ========================================================================== */
const { Pool, types } = require('pg');

/*
 * Mac dinh pg tra ve:
 *  - DATE      -> doi tuong Date cua JS (bi lech mui gio khi JSON.stringify, vd 2026-12-01 thanh 2026-11-30T17:00:00Z)
 *  - NUMERIC   -> chuoi "500000" (vi so tien co the vuot gioi han so cua JS)
 *  - BIGINT    -> chuoi (vd ket qua COUNT(*))
 * Voi bai toan khach san (tien VND < 1e15), doi sang kieu don gian cho Frontend de dung.
 */
types.setTypeParser(1082, (val) => val); // DATE    -> giu nguyen chuoi 'YYYY-MM-DD'
types.setTypeParser(1700, (val) => (val === null ? null : Number(val))); // NUMERIC -> number
types.setTypeParser(20, (val) => (val === null ? null : Number(val))); // BIGINT  -> number

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'hotel_db',
  max: 10,
  // Co dinh mui gio phien lam viec -> CURRENT_DATE luon la "hom nay" theo gio Viet Nam,
  // du may cai PostgreSQL dang dat mui gio nao.
  options: `-c TimeZone=${process.env.DB_TIMEZONE || 'Asia/Ho_Chi_Minh'}`,
});

pool.on('error', (err) => {
  console.error('[DB] Loi ket noi PostgreSQL khong mong muon:', err.message);
});

/**
 * Chay 1 cau SQL don (dung cho phan lon truy van doc).
 * Luon truyen tham so qua $1, $2... de chong SQL Injection, KHONG noi chuoi SQL.
 */
function query(text, params) {
  return pool.query(text, params);
}

/**
 * Chay nhieu cau SQL trong 1 transaction: tat ca thanh cong (COMMIT) hoac khong gi ca (ROLLBACK).
 * @param {(client: import('pg').PoolClient) => Promise<any>} work
 */
async function withTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, withTransaction };
