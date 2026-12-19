import './ManageRoomsPage.css';

export const ManageRoomsPage = () => {
  // TODO (TV4):
  // 1. Hiển thị bảng danh sách phòng chiếu từ GET /api/rooms
  // 2. Form / Modal thêm & sửa phòng (rows, cols, vipRows, normalPrice, vipPrice)
  // 3. Xóa phòng chiếu (DELETE /api/rooms/:id)

  return (
    <div className="manage-rooms-page">
      <h1 className="manage-rooms-page__title">
        Quản lý phòng chiếu (Placeholder — TV4)
      </h1>
      <p className="manage-rooms-page__text">
        TODO (TV4): Xây dựng bảng phòng chiếu và CRUD qua API <code>/api/rooms</code>.
      </p>
    </div>
  );
};
