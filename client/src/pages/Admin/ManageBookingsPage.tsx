import './ManageBookingsPage.css';

export const ManageBookingsPage = () => {
  // TODO (TV5): bảng tra cứu đơn đặt vé theo mã bookingCode và trạng thái (GET /api/bookings/admin)

  return (
    <div className="manage-bookings-page">
      <h1 className="manage-bookings-page__title">
        Quản lý đơn đặt vé (Placeholder — TV5)
      </h1>
      <p className="manage-bookings-page__text">
        TODO (TV5): bảng tra cứu đơn đặt vé theo mã <code>bookingCode</code> và trạng thái qua{' '}
        <code>GET /api/bookings/admin</code>.
      </p>
    </div>
  );
};
