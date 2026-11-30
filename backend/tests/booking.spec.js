/* Test API loi: tim phong trong, chong trung lich, dat/huy/xac nhan, check-in/out */
const { describe, test, before } = require('node:test');
const assert = require('node:assert/strict');
const { app, db, request, resetDatabase, loginAs, ymd } = require('./helpers');

// Ton kho tu seed.sql: Standard 4 phong (301 bao tri), Deluxe 6, Suite 4
const STANDARD = 1;
const DELUXE = 2;
const SUITE = 3;

describe('Booking API', () => {
  let staff;
  let customer; // customer@test.com (id 1)
  let otherCustomer; // huong.khach@test.com (id 10)

  const auth = (token) => ({ Authorization: `Bearer ${token}` });
  const availability = async (checkIn, checkOut, typeId) => {
    const res = await request(app).get(`/api/availability?check_in=${checkIn}&check_out=${checkOut}`);
    assert.equal(res.status, 200);
    return res.body.room_types.find((t) => t.id === typeId).available_count;
  };
  const walkIn = (checkIn, checkOut, typeId, extra = {}) =>
    request(app).post('/api/bookings').set(auth(staff)).send({
      customer_name: 'Khách Lẻ', phone: '0977000000', room_type_id: typeId,
      check_in_date: checkIn, check_out_date: checkOut, guest_count: 1, ...extra,
    });

  before(async () => {
    await resetDatabase();
    staff = await loginAs('letan@test.com');
    customer = await loginAs('customer@test.com');
    otherCustomer = await loginAs('huong.khach@test.com');
  });

  test('Tim phong trong: tra ve gia, so dem, loc theo suc chua', async () => {
    const [d1, d3] = [await ymd(50), await ymd(52)];
    const res = await request(app).get(`/api/availability?check_in=${d1}&check_out=${d3}&guests=3`);
    assert.equal(res.status, 200);
    assert.equal(res.body.nights, 2);
    assert.deepEqual(res.body.room_types.map((t) => t.id), [DELUXE, SUITE]); // Standard chi 2 nguoi
    const suite = res.body.room_types.find((t) => t.id === SUITE);
    assert.equal(suite.available_count, 4);
    assert.equal(suite.total_price, 3000000);
  });

  test('Tim phong trong: validate ngay', async () => {
    const past = await ymd(-1);
    const today = await ymd(0);
    const cases = [
      `check_in=${past}&check_out=${today}`, // qua khu
      `check_in=${today}&check_out=${today}`, // tra = nhan
      'check_in=2026-02-30&check_out=2026-03-02', // ngay khong ton tai
      `check_in=${today}&check_out=${await ymd(40)}`, // qua 30 dem
    ];
    for (const q of cases) {
      const res = await request(app).get(`/api/availability?${q}`);
      assert.equal(res.status, 400, q);
    }
  });

  test('CHONG TRUNG LICH theo tung dem: 2 don dem truoc + 2 don dem sau van con 2 phong cho ca 2 dem', async () => {
    const [n0, n1, n2, n3] = [await ymd(100), await ymd(101), await ymd(102), await ymd(103)];
    for (const [a, b] of [[n0, n1], [n0, n1], [n1, n2], [n1, n2]]) {
      assert.equal((await walkIn(a, b, STANDARD)).status, 201);
    }
    // Dem nao cung chi dung 2/4 phong -> con 2 (neu dem don trung khoang se ra 0 - sai)
    assert.equal(await availability(n0, n2, STANDARD), 2);

    // Lap day dem n0
    assert.equal((await walkIn(n0, n1, STANDARD)).status, 201);
    assert.equal((await walkIn(n0, n1, STANDARD)).status, 201);
    assert.equal(await availability(n0, n2, STANDARD), 0);
    assert.equal(await availability(n1, n3, STANDARD), 2); // khach tra phong sang n1 -> khong trung

    const full = await walkIn(n0, n2, STANDARD);
    assert.equal(full.status, 409);
    assert.match(full.body.message, /hết phòng/);
  });

  test('RACE CONDITION: 10 request dong thoi cho 4 phong Suite -> dung 4 don thanh cong', async () => {
    const [a, b] = [await ymd(120), await ymd(122)];
    const results = await Promise.all(Array.from({ length: 10 }, () => walkIn(a, b, SUITE)));
    const statuses = results.map((r) => r.status).sort();
    assert.equal(statuses.filter((s) => s === 201).length, 4, statuses.join(','));
    assert.equal(statuses.filter((s) => s === 409).length, 6, statuses.join(','));
    assert.equal(await availability(a, b, SUITE), 0);
  });

  test('Khach dat online -> PENDING, dung customer_id cua minh', async () => {
    const res = await request(app).post('/api/bookings').set(auth(customer)).send({
      room_type_id: DELUXE, check_in_date: await ymd(10), check_out_date: await ymd(12), guest_count: 3,
      customer_id: 999, // co tinh gia mao -> bi bo qua
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'PENDING');
    assert.equal(res.body.customer_id, 1);
    assert.equal(res.body.room_id, null);
    assert.equal(res.body.room_type.name, 'Deluxe');
    assert.equal(res.body.nights, 2);
  });

  test('Validate dat phong: vuot suc chua, ngay qua khu, loai phong khong ton tai, SDT sai', async () => {
    const [d1, d2] = [await ymd(10), await ymd(11)];
    const over = await request(app).post('/api/bookings').set(auth(customer))
      .send({ room_type_id: STANDARD, check_in_date: d1, check_out_date: d2, guest_count: 3 });
    assert.equal(over.status, 400);
    const past = await request(app).post('/api/bookings').set(auth(customer))
      .send({ room_type_id: STANDARD, check_in_date: await ymd(-2), check_out_date: d1, guest_count: 1 });
    assert.equal(past.status, 400);
    const noType = await request(app).post('/api/bookings').set(auth(customer))
      .send({ room_type_id: 99, check_in_date: d1, check_out_date: d2, guest_count: 1 });
    assert.equal(noType.status, 404);
    assert.equal((await walkIn(d1, d2, STANDARD, { phone: '123' })).status, 400);
  });

  test('Le tan dat tai quay: SDT da co -> dung lai khach cu; SDT moi -> tao khach le', async () => {
    const [d1, d2] = [await ymd(20), await ymd(21)];
    const old = await walkIn(d1, d2, DELUXE, { phone: '0901000001' });
    assert.equal(old.status, 201);
    assert.equal(old.body.status, 'CONFIRMED');
    assert.equal(old.body.customer_id, 1);

    const fresh = await walkIn(d1, d2, DELUXE, { customer_name: 'Trần Văn Lẻ', phone: '0966123456' });
    assert.equal(fresh.status, 201);
    assert.equal(fresh.body.customer_name, 'Trần Văn Lẻ');
    assert.equal(fresh.body.customer_phone, '0966123456');
  });

  test('Khach chi thay don cua minh', async () => {
    const list = await request(app).get('/api/bookings').set(auth(otherCustomer));
    assert.equal(list.status, 200);
    assert.ok(list.body.length > 0);
    assert.ok(list.body.every((b) => b.customer_id === 10));

    const others = await request(app).get('/api/bookings/101').set(auth(otherCustomer)); // don cua khach 1
    assert.equal(others.status, 404);
    const own = await request(app).get('/api/bookings/102').set(auth(otherCustomer));
    assert.equal(own.status, 200);

    const filtered = await request(app).get('/api/bookings?status=CHECKED_IN').set(auth(staff));
    assert.ok(filtered.body.every((b) => b.status === 'CHECKED_IN'));
    assert.equal((await request(app).get('/api/bookings?status=ABC').set(auth(staff))).status, 400);
  });

  test('Huy don: khach huy don tuong lai -> tra lai phong; huy lan 2 -> 409; huy dung ngay nhan -> 409', async () => {
    const [a, b] = [await ymd(30), await ymd(31)];
    const created = await request(app).post('/api/bookings').set(auth(customer))
      .send({ room_type_id: SUITE, check_in_date: a, check_out_date: b, guest_count: 2 });
    assert.equal(await availability(a, b, SUITE), 3);

    const cancel = await request(app).post(`/api/bookings/${created.body.id}/cancel`).set(auth(customer));
    assert.equal(cancel.status, 200);
    assert.equal(cancel.body.status, 'CANCELLED');
    assert.equal(await availability(a, b, SUITE), 4);

    assert.equal((await request(app).post(`/api/bookings/${created.body.id}/cancel`).set(auth(customer))).status, 409);
    // Don 105 cua khach 1, nhan phong hom nay
    assert.equal((await request(app).post('/api/bookings/105/cancel').set(auth(customer))).status, 409);
    // Khach khac khong huy duoc don cua nguoi khac
    assert.equal((await request(app).post('/api/bookings/106/cancel').set(auth(customer))).status, 404);
  });

  test('Xac nhan don online: PENDING -> CONFIRMED, chi 1 lan', async () => {
    const res = await request(app).post('/api/bookings/106/confirm').set(auth(staff));
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'CONFIRMED');
    assert.equal((await request(app).post('/api/bookings/106/confirm').set(auth(staff))).status, 409);
  });

  test('Check-in: sai loai phong / phong dang co khach / chua den ngay -> 409; hop le -> gan phong', async () => {
    const wrongType = await request(app).post('/api/bookings/104/check-in').set(auth(staff)).send({ room_id: 1 });
    assert.equal(wrongType.status, 409);
    const occupied = await request(app).post('/api/bookings/104/check-in').set(auth(staff)).send({ room_id: 8 });
    assert.equal(occupied.status, 409);
    const notYet = await request(app).post('/api/bookings/106/check-in').set(auth(staff)).send({ room_id: 1 });
    assert.equal(notYet.status, 409);
    assert.match(notYet.body.message, /Chưa đến ngày/);
    assert.equal((await request(app).post('/api/bookings/104/check-in').set(auth(staff)).send({})).status, 400);

    const ok = await request(app).post('/api/bookings/104/check-in').set(auth(staff)).send({ room_id: 3 });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.status, 'CHECKED_IN');
    assert.equal(ok.body.room.room_number, '103');
    assert.equal(ok.body.room.status, 'OCCUPIED');

    // Don thu 2 khong gan duoc vao phong vua co khach
    const sameRoom = await request(app).post('/api/bookings/105/check-in').set(auth(staff)).send({ room_id: 3 });
    assert.equal(sameRoom.status, 409);
  });

  test('Check-out: chua thanh toan -> 409; da thanh toan -> CHECKED_OUT, phong -> CLEANING', async () => {
    const unpaid = await request(app).post('/api/bookings/101/check-out').set(auth(staff));
    assert.equal(unpaid.status, 409);
    assert.match(unpaid.body.message, /Chưa thanh toán/);

    // Gia lap API hoa don cua Duong da thu tien
    await db.query(
      `INSERT INTO invoices (booking_id, room_charge, service_charge, total_amount, payment_method, payment_status, paid_at)
       VALUES (101, 1000000, 300000, 1300000, 'CASH', 'PAID', NOW())`
    );
    const ok = await request(app).post('/api/bookings/101/check-out').set(auth(staff));
    assert.equal(ok.status, 200);
    assert.equal(ok.body.status, 'CHECKED_OUT');
    assert.equal(ok.body.room.status, 'CLEANING');
    assert.equal(ok.body.invoice_status, 'PAID');

    assert.equal((await request(app).post('/api/bookings/101/check-out').set(auth(staff))).status, 409);
  });

  test('Ma don khong hop le / khong ton tai', async () => {
    assert.equal((await request(app).get('/api/bookings/abc').set(auth(staff))).status, 400);
    assert.equal((await request(app).get('/api/bookings/99999').set(auth(staff))).status, 404);
  });
});
