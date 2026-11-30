-- =====================================================================
-- database/schema.sql - CSDL He thong Quan ly Khach san (PostgreSQL)
-- BAN NHAP do Dan (BE Lead) viet theo dac ta 7 bang trong README/dev note
-- de backend chay duoc. Bao (DB) doi chieu, sua va chot ban chinh thuc.
-- Chay tren pgAdmin 4: Query Tool cua database hotel_db.
-- =====================================================================

DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS booking_services CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;
DROP TABLE IF EXISTS room_types CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Nguoi dung (4 vai tro). Khach dang ky -> ACTIVE, nhan vien -> PENDING cho Admin duyet
CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    phone         VARCHAR(15),
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'CUSTOMER'
                  CHECK (role IN ('CUSTOMER', 'RECEPTIONIST', 'HOUSEKEEPING', 'ADMIN')),
    status        VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE'
                  CHECK (status IN ('ACTIVE', 'PENDING', 'REJECTED')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. Loai phong
CREATE TABLE room_types (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(50)    NOT NULL UNIQUE,
    base_price  NUMERIC(12, 0) NOT NULL CHECK (base_price >= 0),
    capacity    INTEGER        NOT NULL CHECK (capacity > 0),
    description TEXT,
    image_url   VARCHAR(255)
);

-- 3. Phong cu the
CREATE TABLE rooms (
    id           SERIAL PRIMARY KEY,
    room_number  VARCHAR(10) NOT NULL UNIQUE,
    floor        INTEGER     NOT NULL,
    room_type_id INTEGER     NOT NULL REFERENCES room_types(id),
    status       VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE'
                 CHECK (status IN ('AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE'))
);

-- 4. Don dat phong. room_id = NULL khi moi dat, chi gan phong cu the luc Check-in
CREATE TABLE bookings (
    id             SERIAL PRIMARY KEY,
    customer_id    INTEGER     NOT NULL REFERENCES users(id),
    room_type_id   INTEGER     NOT NULL REFERENCES room_types(id),
    room_id        INTEGER     REFERENCES rooms(id),
    check_in_date  DATE        NOT NULL,
    check_out_date DATE        NOT NULL,
    guest_count    INTEGER     NOT NULL CHECK (guest_count > 0),
    status         VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                   CHECK (status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_booking_dates CHECK (check_out_date > check_in_date)
);

-- Tang toc truy van kiem tra trung lich theo loai phong + khoang ngay
CREATE INDEX idx_bookings_type_dates ON bookings (room_type_id, check_in_date, check_out_date);
CREATE INDEX idx_bookings_customer   ON bookings (customer_id);

-- 5. Dich vu
CREATE TABLE services (
    id        SERIAL PRIMARY KEY,
    name      VARCHAR(100)   NOT NULL,
    price     NUMERIC(12, 0) NOT NULL CHECK (price >= 0),
    unit      VARCHAR(20)    NOT NULL,
    is_active BOOLEAN        NOT NULL DEFAULT TRUE
);

-- 6. Dich vu phat sinh theo don
CREATE TABLE booking_services (
    id          SERIAL PRIMARY KEY,
    booking_id  INTEGER        NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    service_id  INTEGER        NOT NULL REFERENCES services(id),
    quantity    INTEGER        NOT NULL CHECK (quantity > 0),
    total_price NUMERIC(12, 0) NOT NULL CHECK (total_price >= 0),
    created_at  TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 7. Hoa don (1 don dat phong - 1 hoa don)
CREATE TABLE invoices (
    id             SERIAL PRIMARY KEY,
    booking_id     INTEGER        NOT NULL UNIQUE REFERENCES bookings(id),
    room_charge    NUMERIC(12, 0) NOT NULL DEFAULT 0,
    service_charge NUMERIC(12, 0) NOT NULL DEFAULT 0,
    total_amount   NUMERIC(12, 0) NOT NULL DEFAULT 0,
    payment_method VARCHAR(20)    CHECK (payment_method IN ('CASH', 'TRANSFER')),
    payment_status VARCHAR(20)    NOT NULL DEFAULT 'UNPAID'
                   CHECK (payment_status IN ('UNPAID', 'PAID')),
    paid_at        TIMESTAMPTZ
);
