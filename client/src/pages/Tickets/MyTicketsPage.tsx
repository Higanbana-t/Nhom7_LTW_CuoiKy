
import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import type { IApiResponse, IBooking } from '../../types';

import './MyTicketsPage.css';


export const MyTicketsPage = () => {
  const [bookings, setBookings] = useState<IBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<IBooking | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const bookingId = cancelTarget._id;

    try {
      setCancellingId(bookingId);
      setFeedback(null);
      const res = await axiosClient.patch<IApiResponse<IBooking>>(
        `/bookings/${bookingId}/cancel`
      );
      const updated = res.data.data;

      setBookings((current) =>
        current.map((booking) => {
          if (booking._id !== bookingId) return booking;
          return {
            ...booking,
            ...updated,
            showtimeId:
              typeof updated.showtimeId === 'string'
                ? booking.showtimeId
                : updated.showtimeId,
          };
        })
      );
      setCancelTarget(null);
      setFeedback({ type: 'success', text: 'Hủy vé thành công!' });
    } catch (err) {
      setCancelTarget(null);
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể hủy vé',
      });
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
    return <div className="p-10 text-center text-slate-600 dark:text-slate-300">Đang tải danh sách vé...</div>;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
        <p>{error}</p>
        <button onClick={fetchBookings} className="mt-3 rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700">
          Thử lại
        </button>
      </div>
    );
  }

  return (

    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Vé của tôi</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Danh sách vé xem phim đã đặt.</p>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border p-4 text-sm ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
          <p className="font-semibold text-slate-900 dark:text-white">Bạn chưa có vé nào.</p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Hãy chọn phim và đặt vé nhé!</p>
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
              <div key={booking._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-700">
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Mã vé</p>
                    <p className="font-bold text-slate-900 dark:text-white">{booking.bookingCode}</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      cancelled
                        ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {cancelled ? 'Đã hủy' : 'Đã xác nhận'}
                  </span>
                </div>

                <div className="grid gap-6 p-5 md:grid-cols-[1fr_auto]">
                  <div className="space-y-3 text-slate-700 dark:text-slate-300">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">{movie?.title || 'Không có thông tin phim'}</h2>
                    <p className="text-sm">Thời gian: {showtime ? formatDate(showtime.startTime) : 'Không có thông tin'}</p>
                    <p className="text-sm">Phòng: {room?.name || 'Không có thông tin'}</p>
                    <p className="text-sm">Ghế: {booking.seats.map((seat) => seat.code).join(', ')}</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Tổng tiền: {booking.totalPrice.toLocaleString('vi-VN')}đ
                    </p>

                    {!cancelled && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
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
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Mã QR vé của bạn</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancellingId) setCancelTarget(null);
        }}
        title="Xác nhận hủy vé"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Bạn có chắc chắn muốn hủy vé{' '}
            <strong className="font-semibold text-slate-900 dark:text-white">
              {cancelTarget?.bookingCode}
            </strong>
            ? Ghế đã đặt sẽ được mở lại cho khách khác.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={Boolean(cancellingId)}
              onClick={() => setCancelTarget(null)}
            >
              Giữ lại vé
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={Boolean(cancellingId)}
              onClick={() => void handleConfirmCancel()}
            >
              Xác nhận hủy vé
            </Button>
          </div>
        </div>
      </Modal>

    </div>
  );
};