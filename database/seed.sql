-- =====================================================================
-- database/seed.sql - Du lieu mau (khop voi frontend/js/mock-data.js cua Trung)
-- Chay SAU schema.sql. Mat khau tat ca tai khoan: 123456
-- Ngay cua don dat phong tinh theo CURRENT_DATE de luc demo luon co
-- "khach den hom nay" va "khach di hom nay".
-- =====================================================================

-- bcrypt('123456', 10 rounds)
INSERT INTO users (id, full_name, email, phone, password_hash, role, status, created_at) VALUES
(1,  'Nguyễn Văn Khách',     'customer@test.com',     '0901000001', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'CUSTOMER',     'ACTIVE',   '2026-06-05 08:30:00+07'),
(2,  'Trần Thị Lễ Tân',      'letan@test.com',        '0901000002', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'RECEPTIONIST', 'ACTIVE',   '2026-06-01 08:00:00+07'),
(3,  'Lê Văn Dọn Phòng',     'donphong@test.com',     '0901000003', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'HOUSEKEEPING', 'ACTIVE',   '2026-06-01 08:15:00+07'),
(4,  'Phạm Quản Trị',        'admin@test.com',        '0901000004', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'ADMIN',        'ACTIVE',   '2026-05-20 08:00:00+07'),
(5,  'Hoàng Nhân Viên Mới',  'nhanvienmoi@test.com',  '0901000005', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'RECEPTIONIST', 'PENDING',  '2026-11-26 09:00:00+07'),
(6,  'Vũ Thị Mai',           'maiv@test.com',         '0901000006', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'HOUSEKEEPING', 'PENDING',  '2026-11-27 10:20:00+07'),
(7,  'Đặng Minh Tuấn',       'tuandm@test.com',       '0901000007', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'RECEPTIONIST', 'PENDING',  '2026-11-28 14:45:00+07'),
(8,  'Ngô Lan Anh',          'lananh@test.com',       '0901000008', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'HOUSEKEEPING', 'PENDING',  '2026-11-29 07:10:00+07'),
(9,  'Bùi Quốc Hùng',        'hungbq@test.com',       '0901000009', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'RECEPTIONIST', 'REJECTED', '2026-11-20 11:00:00+07'),
(10, 'Nguyễn Thị Hương',     'huong.khach@test.com',  '0912345678', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'CUSTOMER',     'ACTIVE',   '2026-07-10 09:00:00+07'),
(11, 'Lê Minh Khang',        'khang.khach@test.com',  '0987654321', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'CUSTOMER',     'ACTIVE',   '2026-08-14 15:30:00+07'),
(12, 'Phạm Thu Thảo',        'thao.khach@test.com',   '0933445566', '$2b$10$L9QhBre7lqwqOgIaUbwjnOLqjGP.7DoUBHIQdwDaraH3RjsbijbrW', 'CUSTOMER',     'ACTIVE',   '2026-09-18 11:20:00+07');

INSERT INTO room_types (id, name, base_price, capacity, description, image_url) VALUES
(1, 'Standard', 500000,  2, 'Phòng tiêu chuẩn gọn gàng, đầy đủ tiện nghi cơ bản cho 2 khách.', ''),
(2, 'Deluxe',   800000,  3, 'Phòng rộng rãi có ban công thoáng mát, phù hợp nhóm 3 khách.', ''),
(3, 'Suite',    1500000, 4, 'Phòng hạng sang tách biệt phòng khách và phòng ngủ cho tối đa 4 khách.', '');

INSERT INTO rooms (id, room_number, floor, room_type_id, status) VALUES
(1,  '101', 1, 1, 'AVAILABLE'),
(2,  '102', 1, 1, 'OCCUPIED'),
(3,  '103', 1, 2, 'AVAILABLE'),
(4,  '104', 1, 2, 'CLEANING'),
(5,  '105', 1, 3, 'AVAILABLE'),
(6,  '201', 2, 1, 'AVAILABLE'),
(7,  '202', 2, 1, 'CLEANING'),
(8,  '203', 2, 2, 'OCCUPIED'),
(9,  '204', 2, 2, 'AVAILABLE'),
(10, '205', 2, 3, 'AVAILABLE'),
(11, '301', 3, 1, 'MAINTENANCE'),
(12, '302', 3, 2, 'AVAILABLE'),
(13, '303', 3, 2, 'AVAILABLE'),
(14, '304', 3, 3, 'OCCUPIED'),
(15, '305', 3, 3, 'AVAILABLE');

INSERT INTO services (id, name, price, unit, is_active) VALUES
(1, 'Giặt là',          50000,  'kg',     TRUE),
(2, 'Minibar',          120000, 'lần',    TRUE),
(3, 'Ăn sáng',          150000, 'suất',   TRUE),
(4, 'Đưa đón sân bay',  350000, 'chuyến', TRUE),
(5, 'Spa & Thư giãn',   400000, 'lượt',   TRUE);

INSERT INTO bookings (id, customer_id, room_type_id, room_id, check_in_date, check_out_date, guest_count, status, created_at) VALUES
-- Dang luu tru (khop voi 3 phong OCCUPIED)
(101, 1,  1, 2,    CURRENT_DATE - 2, CURRENT_DATE,     2, 'CHECKED_IN',  NOW() - INTERVAL '2 days'),
(102, 10, 2, 8,    CURRENT_DATE - 1, CURRENT_DATE + 2, 3, 'CHECKED_IN',  NOW() - INTERVAL '1 day'),
(103, 11, 3, 14,   CURRENT_DATE - 1, CURRENT_DATE + 3, 4, 'CHECKED_IN',  NOW() - INTERVAL '1 day'),
-- Khach den hom nay (cho check-in)
(104, 12, 2, NULL, CURRENT_DATE,     CURRENT_DATE + 3, 2, 'CONFIRMED',   NOW() - INTERVAL '1 day'),
(105, 1,  3, NULL, CURRENT_DATE,     CURRENT_DATE + 2, 3, 'CONFIRMED',   NOW() - INTERVAL '1 day'),
-- Don online cho xac nhan
(106, 10, 1, NULL, CURRENT_DATE + 4, CURRENT_DATE + 6, 1, 'PENDING',     NOW()),
-- Da huy
(107, 12, 1, NULL, '2026-11-15',     '2026-11-17',     2, 'CANCELLED',   '2026-11-10 11:00:00+07'),
-- Lich su da tra phong (phuc vu bao cao doanh thu)
(108, 1,  2, 3,    '2026-06-12',     '2026-06-15',     2, 'CHECKED_OUT', '2026-06-10 09:00:00+07'),
(109, 10, 3, 5,    '2026-07-18',     '2026-07-21',     4, 'CHECKED_OUT', '2026-07-15 10:00:00+07'),
(110, 11, 1, 1,    '2026-08-20',     '2026-08-23',     2, 'CHECKED_OUT', '2026-08-18 13:00:00+07'),
(111, 12, 2, 9,    '2026-09-08',     '2026-09-12',     3, 'CHECKED_OUT', '2026-09-05 15:00:00+07'),
(112, 1,  3, 10,   '2026-10-14',     '2026-10-17',     3, 'CHECKED_OUT', '2026-10-12 08:45:00+07'),
(113, 11, 2, 12,   '2026-11-05',     '2026-11-08',     2, 'CHECKED_OUT', '2026-11-03 11:30:00+07');

INSERT INTO booking_services (id, booking_id, service_id, quantity, total_price, created_at) VALUES
(1, 101, 3, 2, 300000, NOW() - INTERVAL '1 day'),
(2, 102, 2, 1, 120000, NOW()),
(3, 103, 4, 1, 350000, NOW()),
(4, 108, 3, 2, 300000, '2026-06-13 07:30:00+07'),
(5, 109, 4, 1, 350000, '2026-07-18 12:00:00+07'),
(6, 111, 1, 3, 150000, '2026-09-10 16:00:00+07'),
(7, 112, 5, 2, 800000, '2026-10-15 18:00:00+07'),
(8, 113, 2, 2, 240000, '2026-11-06 21:00:00+07');

INSERT INTO invoices (id, booking_id, room_charge, service_charge, total_amount, payment_method, payment_status, paid_at) VALUES
(1, 108, 2400000, 300000, 2700000, 'CASH',     'PAID', '2026-06-15 11:30:00+07'),
(2, 109, 4500000, 350000, 4850000, 'TRANSFER', 'PAID', '2026-07-21 10:45:00+07'),
(3, 110, 1500000, 0,      1500000, 'CASH',     'PAID', '2026-08-23 11:15:00+07'),
(4, 111, 3200000, 150000, 3350000, 'TRANSFER', 'PAID', '2026-09-12 12:00:00+07'),
(5, 112, 4500000, 800000, 5300000, 'TRANSFER', 'PAID', '2026-10-17 11:50:00+07'),
(6, 113, 2400000, 240000, 2640000, 'CASH',     'PAID', '2026-11-08 11:20:00+07');

-- Dong bo lai bo dem SERIAL sau khi chen id thu cong (neu khong, INSERT tiep theo se bi trung khoa chinh)
SELECT setval('users_id_seq',            (SELECT MAX(id) FROM users));
SELECT setval('room_types_id_seq',       (SELECT MAX(id) FROM room_types));
SELECT setval('rooms_id_seq',            (SELECT MAX(id) FROM rooms));
SELECT setval('services_id_seq',         (SELECT MAX(id) FROM services));
SELECT setval('bookings_id_seq',         (SELECT MAX(id) FROM bookings));
SELECT setval('booking_services_id_seq', (SELECT MAX(id) FROM booking_services));
SELECT setval('invoices_id_seq',         (SELECT MAX(id) FROM invoices));
