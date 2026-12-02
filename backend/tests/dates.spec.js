/* Unit test cho ham thuan kiem tra trung ngay (khong can DB) */
const test = require('node:test');
const assert = require('node:assert/strict');
const { isDateRangeOverlap, isValidYmd, calcNights } = require('../src/utils/dates');

test('isDateRangeOverlap: cac truong hop trung / khong trung', () => {
  // Trung mot phan
  assert.equal(isDateRangeOverlap('2026-12-01', '2026-12-05', '2026-12-04', '2026-12-08'), true);
  // Bao trum
  assert.equal(isDateRangeOverlap('2026-12-01', '2026-12-10', '2026-12-03', '2026-12-04'), true);
  // Trung y het
  assert.equal(isDateRangeOverlap('2026-12-01', '2026-12-03', '2026-12-01', '2026-12-03'), true);
  // Sat nhau: A tra phong ngay B nhan -> KHONG trung
  assert.equal(isDateRangeOverlap('2026-12-01', '2026-12-03', '2026-12-03', '2026-12-05'), false);
  assert.equal(isDateRangeOverlap('2026-12-03', '2026-12-05', '2026-12-01', '2026-12-03'), false);
  // Tach roi
  assert.equal(isDateRangeOverlap('2026-12-01', '2026-12-02', '2026-12-10', '2026-12-12'), false);
});

test('isValidYmd: loai ngay khong ton tai va sai dinh dang', () => {
  assert.equal(isValidYmd('2026-12-01'), true);
  assert.equal(isValidYmd('2028-02-29'), true); // nam nhuan
  assert.equal(isValidYmd('2026-02-29'), false);
  assert.equal(isValidYmd('2026-13-01'), false);
  assert.equal(isValidYmd('01/12/2026'), false);
  assert.equal(isValidYmd(''), false);
  assert.equal(isValidYmd(undefined), false);
});

test('calcNights: tinh so dem, ke ca qua thang/nam', () => {
  assert.equal(calcNights('2026-12-01', '2026-12-04'), 3);
  assert.equal(calcNights('2026-12-30', '2027-01-02'), 3);
  assert.equal(calcNights('2028-02-28', '2028-03-01'), 2);
});
