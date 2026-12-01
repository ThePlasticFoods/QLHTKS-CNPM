/* ==========================================================================
   src/utils/dates.js - Ham thuan (pure function) xu ly ngay, khong phu thuoc DB
   -> De viet Unit Test (phan cua Duong) ma khong can PostgreSQL.
   Quy uoc: moi ngay deu la chuoi 'YYYY-MM-DD'; khoang luu tru la [check_in, check_out)
   tuc khach o tu dem check_in, tra phong sang check_out (dem check_out KHONG tinh).
   ========================================================================== */

const YMD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Kiem tra chuoi co dung dinh dang YYYY-MM-DD va la ngay co that (loai 2026-02-30) */
function isValidYmd(value) {
  if (typeof value !== 'string' || !YMD_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** So dem luu tru giua 2 ngay (check_out - check_in) */
function calcNights(checkIn, checkOut) {
  const [y1, m1, d1] = checkIn.split('-').map(Number);
  const [y2, m2, d2] = checkOut.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

/**
 * Hai khoang [aStart, aEnd) va [bStart, bEnd) co trung nhau khong?
 * Trung khi: A bat dau truoc khi B ket thuc VA B bat dau truoc khi A ket thuc.
 * Vi du: A = 01->03, B = 03->05 -> KHONG trung (khach A tra phong sang 03, khach B nhan chieu 03).
 * So sanh chuoi 'YYYY-MM-DD' theo thu tu tu dien cung dung bang thu tu thoi gian.
 */
function isDateRangeOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

module.exports = { isValidYmd, calcNights, isDateRangeOverlap };
