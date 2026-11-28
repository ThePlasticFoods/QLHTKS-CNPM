# Hệ thống Web Quản lý Khách sạn (`QLHTKS-CNPM`)

Bài tập lớn học phần **Công nghệ Phần mềm (`CSE1531`)** — **Nhóm 1** (6 thành viên).
Xây dựng hệ thống Web quản lý khách sạn theo quy trình **Agile / Scrum** (4 Sprint × 2 tuần).

---

## 1. Thành viên & Phân công (Scrum Team)

| STT | Thành viên | Vai trò Scrum | Phụ trách Hồ sơ / UML / Test | Phụ trách Kỹ thuật / Code |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Nguyễn Việt Cường** | Product Owner | Chốt Scope, Thu thập yêu cầu, SRS, Đặc tả Use Case, Ghép báo cáo | Giao diện Khách hàng (`index.html`, chi tiết phòng, `my-bookings.html`) |
| 2 | **Phạm Thu Hằng** | Scrum Master | Board Scrum, Biên bản Sprint, Use Case Diagram, Test Plan & Test Case | Quản lý Repo GitHub, `README.md`, Giao diện `housekeeping.html`, Test API |
| 3 | **Nguyễn Chí Bảo** | Developer (DB & BE) | Vẽ ERD & Class Diagram, Mô tả thiết kế CSDL | `database/schema.sql`, `seed.sql` (PostgreSQL), API Phòng / Loại phòng / Dịch vụ / Dọn phòng |
| 4 | **Đỗ Văn Dân** | Developer (BE Lead) | Kiến trúc hệ thống, Đặc tả Use Case (Auth, Check-in/out) | Khung `backend/` (Express + `pg`), API Auth/Phân quyền, Đặt/Hủy phòng (chống trùng lịch), Check-in/Check-out |
| 5 | **Cung Ánh Dương** | Developer (BE & QA) | Báo cáo kiểm thử, Đặc tả Use Case (Hóa đơn/Thanh toán) | API Duyệt quyền nhân viên, Dịch vụ phát sinh, Hóa đơn & Thống kê doanh thu, Unit Test |
| 6 | **Nguyễn Viết Trung** | Developer (FE Lead) | Sitemap & Luồng màn hình | Khung `frontend/` (CSS, `api.js`), Trang Login/Register, Dashboard Lễ tân & Quản trị (`staff-*.html`, `admin-*.html`) |

---

## 2. Đối tượng sử dụng & Chức năng chính (4 Vai trò)

1. **Khách hàng (`CUSTOMER`):** Đăng ký/đăng nhập, tìm kiếm phòng trống theo ngày & sức chứa, xem chi tiết/giá phòng, đặt phòng trực tuyến, xem lịch sử & hủy đơn đặt phòng.
2. **Lễ tân (`RECEPTIONIST`):** Xem sơ đồ phòng theo tầng & trạng thái thời gian thực, tạo đơn tại quầy, thực hiện Check-in (gán phòng thực tế) / Check-out, thêm dịch vụ phát sinh, lập hóa đơn & xác nhận thanh toán.
3. **Nhân viên dọn phòng (`HOUSEKEEPING`):** Xem danh sách phòng đang chờ dọn (`CLEANING`) và cập nhật trạng thái hoàn tất (`AVAILABLE`) hoặc báo bảo trì (`MAINTENANCE`).
4. **Quản trị viên (`ADMIN`):** Duyệt/từ chối yêu cầu cấp quyền tài khoản nhân viên (`PENDING` → `ACTIVE`), quản lý danh mục loại phòng/phòng/giá/dịch vụ, xem thống kê báo cáo doanh thu.

---

## 3. Công nghệ sử dụng (Tech Stack)

- **Frontend:** HTML5, CSS3 (Bootstrap 5 / Tailwind CDN), JavaScript thuần (`fetch` API)
- **Backend:** Node.js + Express.js (`pg`, `cors`, `dotenv`, `bcryptjs`, `jsonwebtoken`)
- **Database:** PostgreSQL (quản lý trực tiếp qua **pgAdmin 4**)
- **Mô hình hóa & Tài liệu:** Draw.io (UML), GitHub / Trello

---

## 4. Cấu trúc thư mục dự án

```text
QLHTKS-CNPM/
├── database/
│   ├── schema.sql          # Script tạo 7 bảng PostgreSQL
│   └── seed.sql            # Dữ liệu mẫu (tài khoản 4 role, phòng, dịch vụ)
├── backend/
│   ├── src/
│   │   ├── config/         # Kết nối PostgreSQL (pg)
│   │   ├── middleware/     # Xác thực JWT & phân quyền theo role
│   │   ├── routes/         # Định tuyến API
│   │   └── controllers/    # Xử lý nghiệp vụ
│   ├── tests/              # Unit Test
│   ├── server.js           # Entry point Backend
│   ├── package.json
│   └── .env.example        # Mẫu biến môi trường (copy thành .env khi chạy)
├── frontend/
│   ├── css/                # Style dùng chung
│   ├── js/                 # Helper gọi API & xử lý giao diện
│   └── *.html              # Các màn hình cho 4 vai trò
├── docs/                   # SRS, Báo cáo, Sơ đồ UML (.drawio), Test Plan & Test Case
├── .gitignore
└── README.md
```

---

## 5. Hướng dẫn cài đặt & chạy chương trình (Local)

> **Yêu cầu cài sẵn:** [Node.js](https://nodejs.org/) (v18 trở lên) và PostgreSQL + **pgAdmin 4**.

### Bước 1: Khởi tạo Cơ sở dữ liệu (trên pgAdmin 4)
1. Mở **pgAdmin 4**, tạo một database mới tên `hotel_db`.
2. Mở **Query Tool** trên `hotel_db`, chạy lần lượt 2 file:
   - `database/schema.sql` (tạo các bảng và ràng buộc)
   - `database/seed.sql` (nạp dữ liệu mẫu)

### Bước 2: Chạy Backend (Node.js + Express)
```bash
cd backend
npm install
```
Tạo file `.env` từ `.env.example` và điền thông tin PostgreSQL của máy bạn:
```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=mat_khau_pgadmin_cua_ban
DB_NAME=hotel_db
JWT_SECRET=chuoi_bi_mat_bat_ky
```
Khởi chạy server:
```bash
npm start
```
*(Backend mặc định chạy tại `http://localhost:3000`)*

### Bước 3: Chạy Frontend
Mở thư mục `frontend/` bằng **Live Server** (extension trên VS Code) tại file `index.html` để tránh lỗi CORS khi gọi API.

---

## 6. Quy trình làm việc trên GitHub (Bắt buộc cho cả 6 thành viên)

1. **Không push trực tiếp lên nhánh `master`** (`master` chỉ dùng cho bản ổn định cuối Sprint / Demo).
2. **Nhánh `dev`** là nhánh tích hợp chung của cả nhóm.
3. Khi bắt đầu 1 công việc mới, luôn kéo code mới nhất từ `dev` và tách nhánh riêng:
   ```bash
   git checkout dev
   git pull origin dev
   git checkout -b feat/ten-thanh-vien-ten-viec
   ```
   *(Ví dụ: `feat/bao-schema`, `feat/dan-auth-api`, `docs/cuong-srs`)*
4. Sau khi hoàn thành, commit rõ ràng và tạo **Pull Request (PR)** vào nhánh `dev` trên GitHub để thành viên khác review trước khi merge:
   ```bash
   git add .
   git commit -m "feat: mô tả ngắn gọn việc đã làm"
   git push origin feat/ten-thanh-vien-ten-viec
   ```
