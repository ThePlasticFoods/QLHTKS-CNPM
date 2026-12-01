/* ==========================================================================
   tests/helpers.js - Dung chung cho test API: tro toi DB rieng (hotel_test),
   nap lai schema.sql + seed.sql truoc moi file test de du lieu luon sach.
   Chay: tao database hotel_test trong pgAdmin, roi `npm test`.
   ========================================================================== */
require('dotenv').config({ quiet: true });

// Ghi de DB_NAME de KHONG BAO GIO xoa du lieu cua hotel_db khi chay test
process.env.DB_NAME = process.env.TEST_DB_NAME || 'hotel_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret';

const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');

const DB_DIR = path.join(__dirname, '..', '..', 'database');

async function resetDatabase() {
  const schema = fs.readFileSync(path.join(DB_DIR, 'schema.sql'), 'utf8');
  const seed = fs.readFileSync(path.join(DB_DIR, 'seed.sql'), 'utf8');
  await db.query(`SET client_min_messages TO WARNING; ${schema}`);
  await db.query(seed);
}

async function loginAs(email, password = '123456') {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`Login ${email} that bai: ${res.status} ${res.body.message}`);
  return res.body.token;
}

/** Ngay cach hom nay `offset` ngay, theo gio cua PostgreSQL (khop voi API) */
async function ymd(offset = 0) {
  const { rows } = await db.query('SELECT (CURRENT_DATE + $1::int)::text AS d', [offset]);
  return rows[0].d;
}

module.exports = { app, db, request, resetDatabase, loginAs, ymd };
