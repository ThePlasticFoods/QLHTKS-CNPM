# Báo cáo kiểm thử Backend API

## Thông tin chung

| Hạng mục | Nội dung |
|---|---|
| Phạm vi kiểm thử | API Hóa đơn (`/api/invoices`), Thống kê (`/api/reports/revenue`, `/api/reports/occupancy`, `/api/reports/services`), Dịch vụ phát sinh (`/api/service-usages`), Quản trị duyệt tài khoản (`/api/admin/users`) |
| Môi trường thực thi | Node.js `node:test` + `supertest`, cơ sở dữ liệu cô lập `hotel_test` (nạp lại `schema.sql` và `seed.sql` qua `helpers.js`) |
| Lệnh chạy kiểm thử | `npm test` (`node --test tests/all.test.js`) |
| Kết quả chạy gần nhất | **28/28 tests pass** (`0 fail`), bao gồm toàn bộ bộ test chung và test suite `Duong Backend APIs (Invoices, Reports, Service Usages, Admin)` |

## Danh sách ca kiểm thử phần Backend phụ trách

| ID | Phạm vi | Kiểm tra chính | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|
| BE-INV-01 | Phân quyền & xác thực | Gọi các endpoint Hóa đơn, Báo cáo, Dịch vụ phát sinh, Admin khi thiếu token (`401`) hoặc sai vai trò (`403`) | Chặn đúng `401` / `403` | Pass |
| BE-INV-02 | Hóa đơn & Báo cáo doanh thu | Lấy danh sách hóa đơn; thống kê doanh thu mặc định (`6` hóa đơn paid, tổng `20340000`, `room_revenue + service_revenue = total_revenue`), lọc theo `group_by=month`, báo lỗi `400` khi ngày sai | Trả đúng số liệu & status `200` / `400` | Pass |
| BE-INV-03 | Báo cáo công suất & dịch vụ | Lấy thống kê phòng/đặt phòng (`15` phòng, `13` booking) và thống kê dịch vụ (`8` lượt dùng, `2610000` doanh thu dịch vụ) | Trả đúng tổng hợp & status `200` | Pass |
| BE-INV-04 | Duyệt / từ chối tài khoản | Lấy danh sách `PENDING`, cập nhật trạng thái sang `ACTIVE` / `REJECTED`, báo lỗi `400` khi trạng thái sai và `404` khi không tìm thấy user | Cập nhật đúng & trả đúng mã lỗi | Pass |
| BE-INV-05 | Dịch vụ phát sinh | Thêm dịch vụ phát sinh tính đúng `total_price`, lọc theo `booking_id`, xóa bản ghi vừa tạo, chặn `quantity = 0` (`400`) | Tạo `201`, xem/xóa `200`, validate `400` | Pass |