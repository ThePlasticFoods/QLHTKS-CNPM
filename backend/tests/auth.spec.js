/* Test API Auth & phan quyen (can PostgreSQL, database hotel_test) */
const { describe, test, before } = require('node:test');
const assert = require('node:assert/strict');
const { app, db, request, resetDatabase, loginAs } = require('./helpers');

describe('Auth API', () => {
  before(resetDatabase);

  test('Khach dang ky -> ACTIVE va dang nhap duoc ngay', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Khách Mới', email: 'Moi@Test.com', phone: '0911111111', password: 'abcdef', role: 'CUSTOMER',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.status, 'ACTIVE');
    assert.equal(res.body.user.email, 'moi@test.com'); // email chuan hoa chu thuong
    assert.equal(res.body.user.password_hash, undefined); // khong lo hash

    const login = await request(app).post('/api/auth/login').send({ email: 'moi@test.com', password: 'abcdef' });
    assert.equal(login.status, 200);
    assert.ok(login.body.token);
    assert.deepEqual(Object.keys(login.body.user).sort(), ['email', 'full_name', 'id', 'phone', 'role', 'status']);
  });

  test('Nhan vien dang ky -> PENDING va chua dang nhap duoc', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Lễ Tân Mới', email: 'lt2@test.com', phone: '0922222222', password: 'abcdef', role: 'RECEPTIONIST',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.status, 'PENDING');

    const login = await request(app).post('/api/auth/login').send({ email: 'lt2@test.com', password: 'abcdef' });
    assert.equal(login.status, 403);
  });

  test('Validate dang ky: trung email, sai SDT, tu xung ADMIN, mat khau ngan', async () => {
    const base = { full_name: 'A', email: 'x@test.com', phone: '0933333333', password: 'abcdef', role: 'CUSTOMER' };
    const cases = [
      [{ ...base, email: 'customer@test.com' }, 409],
      [{ ...base, phone: '12345' }, 400],
      [{ ...base, role: 'ADMIN' }, 400],
      [{ ...base, password: '123' }, 400],
      [{ ...base, email: 'khong-phai-email' }, 400],
    ];
    for (const [body, status] of cases) {
      const res = await request(app).post('/api/auth/register').send(body);
      assert.equal(res.status, status, JSON.stringify(body));
      assert.ok(res.body.message);
    }
  });

  test('Dang nhap sai mat khau / email khong ton tai -> 401 cung 1 thong bao', async () => {
    const wrongPass = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'sai' });
    const noUser = await request(app).post('/api/auth/login').send({ email: 'khong@co.com', password: '123456' });
    assert.equal(wrongPass.status, 401);
    assert.equal(noUser.status, 401);
    assert.equal(wrongPass.body.message, noUser.body.message);
  });

  test('Tai khoan bi tu choi -> 403', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'hungbq@test.com', password: '123456' });
    assert.equal(res.status, 403);
  });

  test('/auth/me: thieu token, token rac -> 401; token dung -> thong tin user', async () => {
    assert.equal((await request(app).get('/api/auth/me')).status, 401);
    assert.equal((await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi')).status, 401);

    const token = await loginAs('admin@test.com');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.role, 'ADMIN');
  });

  test('Phan quyen: khach goi API le tan -> 403, don phong xem don -> 403', async () => {
    const customer = await loginAs('customer@test.com');
    const hk = await loginAs('donphong@test.com');
    const checkIn = await request(app)
      .post('/api/bookings/104/check-in').set('Authorization', `Bearer ${customer}`).send({ room_id: 3 });
    assert.equal(checkIn.status, 403);
    const list = await request(app).get('/api/bookings').set('Authorization', `Bearer ${hk}`);
    assert.equal(list.status, 403);
  });

  test('Token cu mat hieu luc ngay khi tai khoan bi chuyen sang REJECTED', async () => {
    const token = await loginAs('letan@test.com');
    await db.query(`UPDATE users SET status = 'REJECTED' WHERE email = 'letan@test.com'`);
    const res = await request(app).get('/api/bookings').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 401);
    await db.query(`UPDATE users SET status = 'ACTIVE' WHERE email = 'letan@test.com'`);
  });
});
