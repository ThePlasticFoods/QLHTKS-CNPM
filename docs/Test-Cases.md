# Kế hoạch kiểm thử API bằng Postman

**Collection:** [QLKS-API-Test.postman_collection.json](postman/QLKS-API-Test.postman_collection.json)  
**Backend mục tiêu:** nhánh `dev-do-van-dan` (Auth, Booking, Rooms, Room Types, Services, Housekeeping).  
**Kết quả:** Chưa chạy. Backend/PostgreSQL không đang chạy trong workspace nên chưa ghi Pass/Fail.

| ID | Phạm vi | Kiểm tra chính | Kết quả mong đợi |
|---|---|---|---|
| API-01 | Health | `GET /health` | `200`, trạng thái `ok` |
| API-02 | Đăng nhập hợp lệ | Đăng nhập customer, lễ tân, dọn phòng, admin | `200`, trả token |
| API-03 | Đăng nhập sai | Sai mật khẩu customer | `401` |
| API-04 | Hồ sơ và phân quyền | `GET /auth/me` với token, thiếu token, token sai | `200` với token hợp lệ; `401` với token lỗi |
| API-05 | Phòng trống | `GET /availability` với ngày nhận/trả hợp lệ | `200`, có danh sách loại phòng |
| API-06 | Booking | Tạo booking customer, xem chi tiết, hủy booking vừa tạo | Tạo `201`; xem/hủy thành công |
| API-07 | Loại phòng | Danh sách, chi tiết và CRUD theo quyền | Thành công; sai vai trò `403`; xóa loại đang dùng `409` |
| API-08 | Phòng | Danh sách, sơ đồ tầng, lọc trạng thái và CRUD | Thành công; đổi phòng đang có khách `409` |
| API-09 | Dịch vụ | Danh sách, xem dịch vụ ngừng, CRUD | Thành công theo quyền |
| API-10 | Dọn phòng | Danh sách, hoàn tất dọn, báo bảo trì | Thành công; thiếu lý do `400`; cập nhật lặp `409`; sai vai trò `403` |

Collection mới gồm 43 request, có request đọc dữ liệu, kiểm tra quyền và request thay đổi dữ liệu. Chạy trên database test đã nạp schema/seed; không chạy nhóm POST/PUT/PATCH/DELETE trên dữ liệu thật.

Trang `frontend/` mặc định bật `USE_MOCK = true`. Mock có 15 phòng dùng chung trạng thái localStorage; cập nhật hồ sơ mock được giữ qua lần đăng nhập lại trên cùng trình duyệt. Để kiểm tra luồng hồ sơ trên backend, đổi `USE_MOCK` thành `false` trong `frontend/js/api.js`; trang sẽ gọi `GET /auth/me`. Việc cập nhật hồ sơ backend chưa khả dụng vì backend chưa có endpoint tương ứng. Trạng thái phòng dùng `GET /rooms` và `PATCH /rooms/:id/status`. Collection Postman gọi backend trực tiếp, không phụ thuộc cờ mock này.
