# Mini Cinema — Hệ Thống Đặt Vé Xem Phim Trực Tuyến

Ứng dụng web đặt vé xem phim Full-Stack (**MERN + TypeScript**) được phát triển theo kiến trúc Monorepo bởi nhóm **5 thành viên**, hỗ trợ đầy đủ luồng đặt vé cho khách hàng (chọn phim, lịch chiếu, sơ đồ ghế theo thời gian thực, áp mã giảm giá, sinh mã QR, hủy vé) và trang quản trị (thống kê doanh thu, quản lý phim, phòng chiếu, suất chiếu, mã giảm giá, đơn đặt vé) cùng chế độ **Sáng / Tối (Light / Dark Mode)**.

---

## 1. Công nghệ sử dụng

- **Backend (`server/`)**: Node.js (ESM `"type": "module"`), Express, MongoDB & Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Zod, CORS, `dotenv`.
- **Frontend (`client/`)**: React 19, Vite, TypeScript, Tailwind CSS v4 + CSS biến chủ đề (Light/Dark Mode), Redux Toolkit, React Router DOM, Axios, Lucide React, Recharts, `qrcode.react`.

---

## 2. Chức năng chính

### Khách hàng (User)
- **Trang chủ & Danh sách phim (`/`, `/movies`)**: Banner phim nổi bật, chuyển tab Đang chiếu / Sắp chiếu, tìm kiếm (debounce), lọc nhiều thể loại, lọc theo ngày chiếu và phân trang server-side.
- **Chi tiết phim & Lịch chiếu (`/movies/:id`)**: Xem thông tin phim, trailer YouTube modal, chọn lịch chiếu trong 7 ngày tới theo phòng và giá vé thường/VIP.
- **Chọn ghế trực quan (`/booking/:showtimeId`)**: Sơ đồ ghế theo hàng/cột và hàng VIP, đồng hồ giữ ghế 5 phút, polling ghế đã đặt mỗi 5 giây, tự loại ghế xung đột (tối đa 8 ghế/lần).
- **Xác nhận đặt vé & Thanh toán (`/booking/confirm`)**: Kiểm tra thông tin vé, áp dụng/gỡ mã giảm giá (`POST /api/coupons/validate`), chống bấm gửi trùng, xử lý xung đột ghế `409 Conflict`, bảo vệ trạng thái khi tải lại trang.
- **Vé của tôi & Hồ sơ (`/my-tickets`, `/profile`)**: Xem danh sách vé kèm mã QR, hủy vé trước giờ chiếu tối thiểu 2 tiếng (tự động hoàn ghế), cập nhật họ tên và đổi mật khẩu.

### Quản trị viên (Admin — `/admin`)
- **Tổng quan & Thống kê (`/admin`)**: KPI doanh thu, số vé bán, đơn xác nhận/đã hủy và biểu đồ doanh thu theo phim, theo ngày (Recharts) từ MongoDB Aggregation Pipeline.
- **Quản lý Phim (`/admin/movies`)**: Thêm/sửa/xóa phim (chặn xóa khi đã có suất chiếu), phân trang danh sách phim.
- **Quản lý Phòng chiếu (`/admin/rooms`)**: Cấu hình số hàng/cột, chọn hàng VIP, giá vé thường/VIP, xem trước sơ đồ ghế và chặn thu nhỏ phòng khi đã có ghế được đặt.
- **Quản lý Suất chiếu (`/admin/showtimes`)**: Tạo suất chiếu tự tính giờ kết thúc (+15 phút dọn phòng), chặn chồng giờ (`409`), xem cả suất chiếu cũ/mới và chặn xóa suất đã có vé.
- **Quản lý Mã giảm giá (`/admin/coupons`)**: Tạo/sửa/bật-tắt/xóa (có xác nhận) mã khuyến mãi theo phần trăm, mức giảm tối đa và hạn sử dụng theo giờ Việt Nam (`+07:00`).
- **Quản lý Đơn đặt vé (`/admin/bookings`)**: Tra cứu đơn theo mã đặt vé, lọc theo trạng thái, phân trang và xem chi tiết ghế/giảm giá.

---

## 3. Cấu trúc thư mục

```text
cinema-booking-app/
├── .gitignore
├── AI_RULES.md                 # Quy ước phân quyền file, API & state dùng chung
├── README.md
├── server/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js              # Cấu hình Express, CORS, mount /api/*, error handler
│       ├── server.js           # Điểm khởi chạy HTTP server
│       ├── config/db.js        # Kết nối MongoDB
│       ├── models/             # User, Movie, Room, Showtime, Booking, Coupon
│       ├── middlewares/        # authMiddleware (JWT/RBAC), validateMiddleware, errorMiddleware
│       ├── controllers/        # Logic nghiệp vụ public & admin
│       ├── routes/             # authRoutes, movieRoutes, roomRoutes, showtimeRoutes, bookingRoutes, couponRoutes, statsRoutes
│       └── seed/seedData.js    # Script nạp dữ liệu mẫu
└── client/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    ├── public/
    │   └── favicon.svg         # Logo tab trình duyệt
    └── src/
        ├── App.tsx             # Định tuyến Public, ProtectedRoute & Admin
        ├── index.css           # Tailwind v4 & biến màu Light/Dark Mode
        ├── types/index.ts      # TypeScript interfaces dùng chung
        ├── api/axiosClient.ts  # Axios interceptor gắn JWT, xử lý 401 & lỗi mạng/timeout
        ├── context/            # AuthContext, ThemeContext
        ├── store/              # Redux store, hooks, bookingSlice
        ├── hooks/              # useDebounce, useLocalStorage, useCountdown
        ├── components/         # common/* (Button, Input, Modal, Badge, MovieCard, Pagination, Spinner) & layout/*
        └── pages/              # Home, Auth, Booking, Tickets, Profile, Admin
```

---

## 4. Hướng dẫn cài đặt và chạy dự án

### Yêu cầu môi trường
- **Node.js** >= 18
- **MongoDB** đang chạy cục bộ (mặc định `mongodb://127.0.0.1:27017/mini_cinema`)

### Bước 1: Tạo file biến môi trường (nếu clone mới)
- Tạo `server/.env` từ `server/.env.example`:
  ```env
  PORT=5000
  MONGO_URI=mongodb://127.0.0.1:27017/mini_cinema
  JWT_SECRET=mini_cinema_super_secret_key_2026
  JWT_EXPIRES_IN=7d
  CLIENT_URL=http://localhost:5173
  ```
- Tạo `client/.env` từ `client/.env.example`:
  ```env
  VITE_API_URL=http://localhost:5000/api
  ```

### Bước 2: Khởi chạy Backend (`server/`)
```bash
cd server
npm install
npm run seed   # Nạp dữ liệu mẫu vào MongoDB
npm run dev    # Chạy API tại http://localhost:5000 (hoặc npm start)
```

### Bước 3: Khởi chạy Frontend (`client/`)
```bash
cd client
npm install
npm run dev    # Chạy Vite dev server tại http://localhost:5173
```

Lệnh kiểm tra build production của Frontend:
```bash
cd client
npm run build  # Chạy tsc -b && vite build
```

### Tài khoản & Dữ liệu mẫu (sau khi chạy `npm run seed`)
- **Admin**: `admin@cinema.vn` / `123456`
- **User**: `user@cinema.vn` / `123456`
- **Dữ liệu nạp sẵn**: 10 phim (6 đang chiếu, 4 sắp chiếu), 3 phòng chiếu, 18 suất chiếu, 2 đơn đặt vé mẫu.
- **Mã giảm giá**:
  - `CINEMA10`: Giảm 10%, tối đa 30.000đ
  - `VIP20`: Giảm 20%, tối đa 60.000đ

---

## 5. Tổng hợp API Backend (`/api/*`)

| Nhóm | Endpoint | Quyền | Chức năng |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Kiểm tra trạng thái API |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login` | Public | Đăng ký, đăng nhập |
| **Profile** | `GET /api/auth/me`, `PUT /api/auth/profile`, `PATCH /api/auth/password` | User | Lấy phiên, cập nhật hồ sơ, đổi mật khẩu |
| **Movies** | `GET /api/movies`, `GET /api/movies/:id` | Public | Lọc/phân trang phim, chi tiết phim + lịch chiếu |
| **Movies (Admin)** | `POST /api/movies`, `PUT /api/movies/:id`, `DELETE /api/movies/:id` | Admin | Thêm/sửa/xóa phim |
| **Rooms** | `GET/POST /api/rooms`, `GET/PUT/DELETE /api/rooms/:id` | Admin | Quản lý phòng chiếu & sơ đồ ghế |
| **Showtimes** | `GET /api/showtimes`, `GET /api/showtimes/:id`, `GET /api/showtimes/:id/seats` | Public | Lịch chiếu sắp tới, chi tiết & ghế đã đặt |
| **Showtimes (Admin)** | `GET /api/showtimes/admin`, `POST /api/showtimes`, `DELETE /api/showtimes/:id` | Admin | Xem mọi suất chiếu, tạo (chặn trùng giờ), xóa |
| **Bookings** | `POST /api/bookings`, `GET /api/bookings/my`, `PATCH /api/bookings/:id/cancel` | User | Đặt vé nguyên tử (`409` nếu trùng), xem & hủy vé |
| **Bookings (Admin)** | `GET /api/bookings/admin` | Admin | Tra cứu, lọc & phân trang toàn bộ đơn đặt vé |
| **Coupons** | `POST /api/coupons/validate` | User | Kiểm tra & tính số tiền giảm |
| **Coupons (Admin)** | `GET/POST /api/coupons`, `PUT/DELETE /api/coupons/:id` | Admin | Quản lý mã giảm giá |
| **Stats** | `GET /api/stats/revenue` | Admin | Thống kê KPI & doanh thu theo phim/ngày |

---

## 6. Phân công nhóm 5 thành viên

| Thành viên | Nhánh tính năng | Backend (`server/src/`) | Frontend (`client/src/`) |
| --- | --- | --- | --- |
| ** Trường** | `feat/core-auth-movies` | `controllers/authController.js`, `controllers/moviePublicController.js` | `components/common/*`, `components/layout/MainLayout.tsx`, `pages/Home/*`, `pages/Auth/*` |
| ** Thắng** | `feat/detail-seatmap` | `controllers/showtimePublicController.js` | `store/bookingSlice.ts`, `hooks/useCountdown.ts`, `pages/Booking/*` |
| ** Khánh ** | `feat/booking-tickets` | `controllers/bookingController.js`, `controllers/couponPublicController.js`, `controllers/userProfileController.js` | `pages/Tickets/*`, `pages/Profile/*` |
| ** Công ** | `feat/admin-operations` | `controllers/movieAdminController.js`, `controllers/roomController.js`, `controllers/showtimeAdminController.js` | `components/layout/AdminLayout.tsx`, `pages/Admin/ManageMoviesPage.tsx`, `pages/Admin/ManageRoomsPage.tsx`, `pages/Admin/ManageShowtimesPage.tsx` |
| ** Quân ** | `feat/admin-stats-coupons` | `controllers/statsController.js`, `controllers/couponAdminController.js`, `controllers/bookingAdminController.js` | `pages/Admin/DashboardPage.tsx`, `pages/Admin/ManageCouponsPage.tsx`, `pages/Admin/ManageBookingsPage.tsx` |
