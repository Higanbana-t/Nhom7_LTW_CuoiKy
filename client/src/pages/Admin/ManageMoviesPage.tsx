import './ManageMoviesPage.css';

export const ManageMoviesPage = () => {
  // TODO (TV4):
  // 1. Hiển thị bảng danh sách phim từ GET /api/movies
  // 2. Tạo Modal thêm / chỉnh sửa phim (POST /api/movies, PUT /api/movies/:id)
  // 3. Xác nhận xóa phim (DELETE /api/movies/:id)

  return (
    <div className="manage-movies-page">
      <h1 className="manage-movies-page__title">
        Quản lý phim (Placeholder — TV4)
      </h1>
      <p className="manage-movies-page__text">
        TODO (TV4): Xây dựng bảng quản lý phim và CRUD qua API <code>/api/movies</code>.
      </p>
    </div>
  );
};
