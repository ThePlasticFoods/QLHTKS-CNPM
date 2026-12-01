# Hồ sơ nộp – Hệ thống quản lý khách sạn

**Sinh viên:** Phạm Thu Hằng

## Tệp bàn giao

- `UseCase.png` và `UseCase.drawio`: sơ đồ tổng quan hệ thống.
- `UseCase-Don-phong.png` và `UseCase-Don-phong.drawio`: sơ đồ Use Case dọn phòng.
- `UseCase-Specification.md`: đặc tả Use Case dọn phòng.
- `Test-Cases.md`: kế hoạch kiểm thử API.
- `postman/QLKS-API-Test.postman_collection.json`: collection Postman tổng hợp.
- `../frontend/`: giao diện dọn phòng và hồ sơ cá nhân (`css/`, `js/`).

## Chạy API test

1. Dùng backend tích hợp trên nhánh `dev-do-van-dan`.
2. Tạo database **test** trong PostgreSQL, nạp `database/schema.sql` và `database/seed.sql`; cấu hình `backend/.env` trỏ đến database test.
3. Trong thư mục `backend/`, chạy `npm install`, sau đó `npm start`.
4. Mở Postman → **Import** → chọn `postman/QLKS-API-Test.postman_collection.json`.
5. Giữ `baseUrl` là `http://localhost:3000/api`. Chạy folder **0. Kết nối API**, tiếp theo **1. Đăng nhập & hồ sơ**, rồi chạy các folder API cần kiểm tra.

Tài khoản mẫu dùng mật khẩu `123456`. Các request POST/PUT/PATCH/DELETE có thể thay đổi dữ liệu; chỉ chạy trên database test.

Trang `frontend/` mặc định chạy dữ liệu giả (`USE_MOCK = true` trong `frontend/js/api.js`). Fixture 15 phòng nằm trong `frontend/js/mock-data.js`; trạng thái được giữ trong localStorage, hồ sơ đã sửa cũng được lưu theo tài khoản và dùng lại khi đăng nhập lại trên cùng trình duyệt. Muốn trang hồ sơ đọc backend, đổi thành `USE_MOCK = false`, khởi động backend và đăng nhập bằng tài khoản trong database test. Khi đó trang gọi `GET /auth/me`; backend hiện chưa có API cập nhật hồ sơ nên thao tác sửa bị khóa. Trạng thái phòng dùng `GET /rooms` và `PATCH /rooms/:id/status`. Các request trong Postman vẫn gọi backend độc lập với chế độ mock của giao diện.
