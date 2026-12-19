import './ManageShowtimesPage.css';

export const ManageShowtimesPage = () => {
  // TODO (TV4):
  // 1. Hiển thị bảng danh sách suất chiếu theo ngày / phòng / phim (GET /api/showtimes)
  // 2. Form tạo suất chiếu mới (POST /api/showtimes) và hiển thị thông báo lỗi nếu bị chồng giờ trong cùng phòng
  // 3. Xóa suất chiếu (DELETE /api/showtimes/:id)

  return (
    <div className="manage-showtimes-page">
      <h1 className="manage-showtimes-page__title">
        Quản lý suất chiếu (Placeholder — TV4)
      </h1>
      <p className="manage-showtimes-page__text">
        TODO (TV4): Xây dựng bảng suất chiếu, tạo suất chiếu chống chồng giờ và xóa suất chiếu qua <code>/api/showtimes</code>.
      </p>
    </div>
  );
};
