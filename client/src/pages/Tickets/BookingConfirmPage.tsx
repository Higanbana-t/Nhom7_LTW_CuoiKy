import { useAppSelector } from '../../store/hooks';
import './BookingConfirmPage.css';

export const BookingConfirmPage = () => {
  const { showtimeId, movieTitle, selectedSeats } = useAppSelector(
    (state) => state.booking
  );

  // TODO (TV3):
  // 1. Kiểm tra nếu chưa có showtimeId hoặc selectedSeats rỗng thì điều hướng về trang chủ hoặc trang chọn ghế
  // 2. Nhập & kiểm tra mã giảm giá qua POST /api/coupons/validate, dispatch applyCoupon(...)
  // 3. Gọi POST /api/bookings để xác nhận đặt vé; nếu lỗi 409 (ghế đã bị đặt), thông báo rõ và cho quay lại chọn ghế
  // 4. Khi đặt thành công: dispatch clearBooking() và điều hướng sang /my-tickets

  return (
    <div className="booking-confirm-page">
      <h1 className="booking-confirm-page__title">
        Xác nhận đặt vé &amp; Thanh toán (Placeholder — TV3)
      </h1>
      <p className="booking-confirm-page__text">
        Suất chiếu Redux: <code>{showtimeId ?? 'Chưa chọn'}</code> — Phim:{' '}
        <code>{movieTitle || 'Chưa có'}</code> — Số ghế: <code>{selectedSeats.length}</code>
      </p>
      <p className="booking-confirm-page__text">
        TODO (TV3): Áp mã giảm giá, gọi <code>POST /api/bookings</code> và xử lý lỗi 409 trùng ghế.
      </p>
    </div>
  );
};
