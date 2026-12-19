
import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { QRCodeSVG } from 'qrcode.react';
import type { IApiResponse, IBooking } from '../../types';

import './MyTicketsPage.css';


export const MyTicketsPage = () => {
  const [bookings, setBookings] = useState<IBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axiosClient.get<IApiResponse<IBooking[]>>('/bookings/my');
      setBookings(res.data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách vé');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (bookingId: string) => {
    if (!window.confirm('Mày có chắc chắn muốn hủy vé này không?')) return;

    try {
      setCancellingId(bookingId);
      const res = await axiosClient.patch<IApiResponse<IBooking>>(
        `/bookings/${bookingId}/cancel`
      );

      setBookings((current) =>
        current.map((booking) =>
          booking._id === bookingId ? res.data.data : booking
        )
      );
      alert('Hủy vé thành công!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Không thể hủy vé');
    } finally {
      setCancellingId(null);
    }
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

  const canCancel = (booking: IBooking) => {
    if (booking.status !== 'confirmed' || typeof booking.showtimeId === 'string') {
      return false;
    }

    const remaining =
      new Date(booking.showtimeId.startTime).getTime() - Date.now();

    return remaining >= 2 * 60 * 60 * 1000;
  };

  if (loading) {
    return <div className="p-10 text-center">Đang tải danh sách vé...</div>;
  }

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 p-6 text-red-700">
        <p>{error}</p>
        <button onClick={fetchBookings} className="mt-3 rounded bg-red-600 px-4 py-2 text-white">
          Thử lại
        </button>
      </div>
    );
  }

  return (

    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Vé của tôi</h1>
        <p className="mt-1 text-sm text-slate-500">Danh sách vé xem phim đã đặt.</p>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center dark:border-slate-700">
          <p className="font-semibold">Bạn chưa có vé nào.</p>
          <p className="mt-2 text-sm text-slate-500">Hãy chọn phim và đặt vé nhé!</p>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((booking) => {
            const showtime =
              typeof booking.showtimeId === 'string' ? null : booking.showtimeId;
            const movie =
              showtime && typeof showtime.movieId !== 'string'
                ? showtime.movieId
                : null;
            const room =
              showtime && typeof showtime.roomId !== 'string'
                ? showtime.roomId
                : null;
            const cancelled = booking.status === 'cancelled';

            return (
              <div key={booking._id} className="overflow-hidden rounded-2xl border bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5 dark:border-slate-700">
                  <div>
                    <p className="text-sm text-slate-500">Mã vé</p>
                    <p className="font-bold">{booking.bookingCode}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${cancelled ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {cancelled ? 'Đã hủy' : 'Đã xác nhận'}
                  </span>
                </div>

                <div className="grid gap-6 p-5 md:grid-cols-[1fr_auto]">
                  <div className="space-y-3">
                    <h2 className="text-xl font-bold">{movie?.title || 'Không có thông tin phim'}</h2>
                    <p className="text-sm">Thời gian: {showtime ? formatDate(showtime.startTime) : 'Không có thông tin'}</p>
                    <p className="text-sm">Phòng: {room?.name || 'Không có thông tin'}</p>
                    <p className="text-sm">Ghế: {booking.seats.map((seat) => seat.code).join(', ')}</p>
                    <p className="text-sm">
                      Tổng tiền: {booking.totalPrice.toLocaleString('vi-VN')} VNĐ
                    </p>

                    {!cancelled && (
                      <button
                        onClick={() => handleCancel(booking._id)}
                        disabled={!canCancel(booking) || cancellingId === booking._id}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {cancellingId === booking._id
                          ? 'Đang hủy...'
                          : canCancel(booking)
                            ? 'Hủy vé'
                            : 'Không thể hủy vé'}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                    <QRCodeSVG value={booking.bookingCode} size={140} level="H" />
                    <p className="mt-2 text-xs text-slate-500">Mã QR vé của bạn</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

    <div className="my-tickets-page">
      <h1 className="my-tickets-page__title">
        Vé của tôi (Placeholder — TV3)
      </h1>
      <p className="my-tickets-page__text">
        TODO (TV3): Tải danh sách vé từ <code>/api/bookings/my</code>, hiển thị mã QR bằng <code>qrcode.react</code> và xử lý hủy vé trước 2 tiếng.
      </p>

    </div>
  );
};