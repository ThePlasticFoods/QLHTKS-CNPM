/* ==========================================================================
   src/utils/availability.js - Tinh so phong trong theo loai phong (CHONG TRUNG LICH)

   Vi sao khong dem "so don trung khoang ngay" don gian?
     Loai Standard co 1 phong. Don A o dem 01, don B o dem 02. Khach moi hoi 01->03.
     Dem don trung khoang = 2 -> bao het phong, nhung thuc te moi dem chi dung 1 phong
     va 1 phong do da kin ca 2 dem -> dung la het. Nguoc lai, neu co 2 phong,
     dem don trung = 2 -> bao het, trong khi moi dem van con 1 phong -> SAI.
   Cach dung: xet TUNG DEM trong khoang khach muon o, lay dem dong nhat (peak):
     so phong trong = tong phong dang kinh doanh - so don chiem phong o dem dong nhat.

   Don chiem phong: PENDING, CONFIRMED, CHECKED_IN (CANCELLED / CHECKED_OUT thi khong).
   Phong MAINTENANCE khong tinh vao tong phong.
   ========================================================================== */

const ACTIVE_BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'CHECKED_IN'];

/**
 * @param {import('pg').PoolClient | {query: Function}} client - pool hoac client trong transaction
 * @param {object} opts
 * @param {string} opts.checkIn  - 'YYYY-MM-DD'
 * @param {string} opts.checkOut - 'YYYY-MM-DD' (> checkIn)
 * @param {number} [opts.roomTypeId] - chi tinh 1 loai phong
 * @param {number} [opts.minCapacity] - chi lay loai phong chua du so khach
 * @returns {Promise<Array<object>>} moi loai phong kem total_rooms, available_count
 */
async function getAvailability(client, { checkIn, checkOut, roomTypeId = null, minCapacity = null }) {
  const sql = `
    WITH nights AS (
      -- Moi dem khach muon o: checkIn, checkIn+1, ..., checkOut-1
      SELECT generate_series($1::date, $2::date - 1, INTERVAL '1 day')::date AS night
    ),
    inventory AS (
      SELECT rt.id AS room_type_id,
             COUNT(r.id) FILTER (WHERE r.status <> 'MAINTENANCE')::int AS total_rooms
      FROM room_types rt
      LEFT JOIN rooms r ON r.room_type_id = rt.id
      GROUP BY rt.id
    ),
    usage_per_night AS (
      SELECT b.room_type_id, n.night, COUNT(*)::int AS used
      FROM nights n
      JOIN bookings b
        ON b.check_in_date <= n.night
       -- Khach CHECKED_IN o qua han van dang giu phong that -> tinh den it nhat hom nay
       AND n.night < CASE WHEN b.status = 'CHECKED_IN'
                          THEN GREATEST(b.check_out_date, CURRENT_DATE + 1)
                          ELSE b.check_out_date END
      WHERE b.status = ANY($3::text[])
      GROUP BY b.room_type_id, n.night
    ),
    peak AS (
      SELECT room_type_id, MAX(used)::int AS max_used
      FROM usage_per_night
      GROUP BY room_type_id
    )
    SELECT rt.id, rt.name, rt.base_price, rt.capacity, rt.description, rt.image_url,
           i.total_rooms,
           GREATEST(i.total_rooms - COALESCE(p.max_used, 0), 0)::int AS available_count
    FROM room_types rt
    JOIN inventory i ON i.room_type_id = rt.id
    LEFT JOIN peak p ON p.room_type_id = rt.id
    WHERE ($4::int IS NULL OR rt.id = $4::int)
      AND ($5::int IS NULL OR rt.capacity >= $5::int)
    ORDER BY rt.base_price, rt.id
  `;
  const { rows } = await client.query(sql, [
    checkIn,
    checkOut,
    ACTIVE_BOOKING_STATUSES,
    roomTypeId,
    minCapacity,
  ]);
  return rows;
}

module.exports = { getAvailability, ACTIVE_BOOKING_STATUSES };
