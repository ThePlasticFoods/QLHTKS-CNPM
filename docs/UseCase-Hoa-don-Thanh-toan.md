# Đặc tả Use Case: Quản lý hóa đơn & thanh toán

## Thông tin chung

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-INV-01 |
| Tên | Xem danh sách / chi tiết hóa đơn & thanh toán |
| Tác nhân chính | Nhân viên lễ tân / Quản trị viên |
| Mục tiêu | Tra cứu hóa đơn, kiểm tra tiền phòng và dịch vụ phát sinh, xác nhận thanh toán hóa đơn |
| Tiền điều kiện | Người dùng đã đăng nhập với vai trò lễ tân hoặc quản trị viên; hệ thống có dữ liệu đơn đặt phòng, dịch vụ phát sinh và hóa đơn |
| Hậu điều kiện | Thông tin hóa đơn được hiển thị đầy đủ; khi thanh toán thành công, trạng thái hóa đơn cập nhật thành đã thanh toán và phản ánh vào báo cáo doanh thu |
| Kích hoạt | Nhân viên mở màn hình quản lý hóa đơn hoặc thao tác thanh toán cho đơn đặt phòng |

## Luồng chính: xem chi tiết và xác nhận thanh toán hóa đơn

1. Tác nhân mở danh sách hóa đơn hoặc chọn hóa đơn / đơn đặt phòng cần xử lý.
2. Hệ thống kiểm tra quyền truy cập và truy vấn thông tin hóa đơn kèm tiền phòng, dịch vụ phát sinh (`booking_services`) và tổng tiền.
3. Hệ thống hiển thị thông tin hóa đơn và trạng thái thanh toán hiện tại.
4. Tác nhân chọn **Xác nhận thanh toán** (và phương thức thanh toán nếu áp dụng).
5. Hệ thống kiểm tra trạng thái hợp lệ của hóa đơn, cập nhật trạng thái sang đã thanh toán và lưu thông tin thanh toán.
6. Hệ thống thông báo thanh toán thành công và cập nhật lại dữ liệu hóa đơn.

## Luồng thay thế và ngoại lệ

- **A1 – Lọc / tra cứu hóa đơn:** tác nhân lọc danh sách hóa đơn theo điều kiện; hệ thống trả về danh sách phù hợp hoặc danh sách rỗng nếu không có bản ghi khớp.
- **E1 – Chưa đăng nhập hoặc sai token:** hệ thống từ chối truy cập với mã `401`.
- **E2 – Không đủ quyền:** nếu tài khoản không thuộc quyền cho phép (ví dụ khách hàng gọi API quản trị/lễ tân), hệ thống trả về `403`.
- **E3 – Không tìm thấy hóa đơn:** mã/ID hóa đơn không tồn tại -> hệ thống trả về `404`.
- **E4 – Trạng thái không hợp lệ hoặc dữ liệu sai:** hóa đơn đã thanh toán trước đó, đơn ở trạng thái không thể thanh toán hoặc tham số sai -> hệ thống báo lỗi (`400` / `409` theo quy tắc nghiệp vụ của hệ thống).

## Quy tắc nghiệp vụ

1. Chỉ người dùng có quyền hợp lệ mới được xem toàn bộ hóa đơn hoặc xác nhận thanh toán.
2. Tổng thanh toán gắn với tiền phòng của đơn đặt phòng và các dịch vụ phát sinh liên quan.
3. Hóa đơn đã thanh toán là cơ sở cho luồng trả phòng (`CHECKED_OUT`) và thống kê doanh thu.
4. Mọi thao tác cập nhật trạng thái thanh toán cần đảm bảo tính nhất quán dữ liệu.