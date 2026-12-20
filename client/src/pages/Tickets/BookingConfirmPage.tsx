import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Film,
  Mail,
  MapPin,
  ShieldCheck,
  Tag,
  Ticket,
  User,
  X,
} from 'lucide-react';
import axiosClient, { type NormalizedApiError } from '../../api/axiosClient';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { useAuth } from '../../context/AuthContext';
import { applyCoupon, clearBooking } from '../../store/bookingSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type {
  IApiResponse,
  IBooking,
  IMovie,
  IRoom,
  ISeatSelection,
  IShowtime,
} from '../../types';
import './BookingConfirmPage.css';

interface ValidateCouponData {
  code: string;
  discountPercent: number;
  discountAmount: number;
  totalPrice: number;
}

interface BookingErrorState {
  type: 'conflict' | 'auth' | 'timeout' | 'general';
  message: string;
}

const FALLBACK_POSTER =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='300' viewBox='0 0 200 300'><rect width='200' height='300' fill='%231e293b'/><text x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='14'>Mini Cinema</text></svg>";

const formatVnd = (amount: number): string =>
  `${Math.max(0, amount).toLocaleString('vi-VN')}đ`;

const formatShowDate = (isoString: string): string => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'Đang cập nhật';
  }
  return date.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatShowTime = (isoString: string): string => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

const isPopulatedMovie = (movieId: string | IMovie): movieId is IMovie =>
  typeof movieId === 'object' && movieId !== null && '_id' in movieId;

const isPopulatedRoom = (roomId: string | IRoom): roomId is IRoom =>
  typeof roomId === 'object' && roomId !== null && '_id' in roomId;

const isTimeoutError = (error: NormalizedApiError): boolean =>
  /timeout|exceeded/i.test(error.message);

const mapCouponErrorMessage = (error: NormalizedApiError): string => {
  if (error.status === 401) {
    return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để áp dụng mã giảm giá.';
  }
  if (error.status === 404 || error.status === 400) {
    return error.message || 'Mã giảm giá không hợp lệ hoặc đã hết hạn.';
  }
  if (error.status !== undefined && error.status >= 500) {
    return 'Hệ thống đang gặp sự cố khi kiểm tra mã giảm giá. Vui lòng thử lại sau.';
  }
  if (!error.status && isTimeoutError(error)) {
    return 'Kiểm tra mã giảm giá vượt quá thời gian chờ (15 giây). Vui lòng thử lại.';
  }
  if (!error.status) {
    return 'Không thể kết nối đến máy chủ để kiểm tra mã giảm giá. Vui lòng kiểm tra mạng.';
  }
  return error.message || 'Không thể áp dụng mã giảm giá.';
};

const mapBookingError = (error: NormalizedApiError): BookingErrorState => {
  if (error.status === 409) {
    return {
      type: 'conflict',
      message:
        error.message ||
        'Một hoặc nhiều ghế bạn chọn vừa được người khác đặt. Vui lòng quay lại chọn ghế khác.',
    };
  }

  if (error.status === 401) {
    return {
      type: 'auth',
      message:
        'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại để hoàn tất đặt vé.',
    };
  }

  if (error.status === 400 || error.status === 404) {
    return {
      type: 'general',
      message:
        error.message || 'Thông tin đặt vé không hợp lệ. Vui lòng kiểm tra lại.',
    };
  }

  if (error.status !== undefined && error.status >= 500) {
    return {
      type: 'general',
      message:
        'Hệ thống máy chủ đang gặp sự cố khi xử lý đặt vé. Vui lòng thử lại sau ít phút.',
    };
  }

  if (!error.status && isTimeoutError(error)) {
    return {
      type: 'timeout',
      message:
        'Yêu cầu đặt vé vượt quá thời gian chờ (15 giây). Vui lòng kiểm tra lại mục "Vé của tôi" hoặc thử kết nối lại.',
    };
  }

  if (!error.status) {
    return {
      type: 'general',
      message:
        'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.',
    };
  }

  return {
    type: 'general',
    message: error.message || 'Đã xảy ra lỗi khi đặt vé. Vui lòng thử lại.',
  };
};

export const BookingConfirmPage = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user } = useAuth();

  const { showtimeId, movieTitle, roomName, startTime, selectedSeats, coupon } =
    useAppSelector((state) => state.booking);

  const [showtimeDetail, setShowtimeDetail] = useState<IShowtime | null>(null);
  const [couponInput, setCouponInput] = useState<string>(() => coupon?.code ?? '');
  const [appliedCoupon, setAppliedCoupon] = useState<ValidateCouponData | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState<boolean>(false);
  const [couponError, setCouponError] = useState<string>('');
  const [couponSuccess, setCouponSuccess] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isBookingCompleted, setIsBookingCompleted] = useState<boolean>(false);
  const [bookingError, setBookingError] = useState<BookingErrorState | null>(null);

  const submitLockRef = useRef<boolean>(false);

  const sortedSeats = useMemo<ISeatSelection[]>(
    () =>
      [...selectedSeats].sort((a, b) =>
        a.code.localeCompare(b.code, 'en', { numeric: true })
      ),
    [selectedSeats]
  );

  const subtotal = useMemo<number>(
    () => sortedSeats.reduce((sum, seat) => sum + seat.price, 0),
    [sortedSeats]
  );

  const seatSummary = useMemo(() => {
    const normalSeats = sortedSeats.filter((seat) => seat.type === 'normal');
    const vipSeats = sortedSeats.filter((seat) => seat.type === 'vip');
    return {
      normalCount: normalSeats.length,
      normalTotal: normalSeats.reduce((sum, seat) => sum + seat.price, 0),
      vipCount: vipSeats.length,
      vipTotal: vipSeats.reduce((sum, seat) => sum + seat.price, 0),
    };
  }, [sortedSeats]);

  // Bổ sung thông tin poster, thời lượng phim và giờ kết thúc từ API chi tiết suất chiếu
  useEffect(() => {
    if (!showtimeId || selectedSeats.length === 0) {
      return undefined;
    }

    let isActive = true;

    const fetchShowtimeDetail = async () => {
      try {
        const response = await axiosClient.get<IApiResponse<IShowtime>>(
          `/showtimes/${showtimeId}`
        );
        if (isActive) {
          setShowtimeDetail(response.data.data);
        }
      } catch {
        // Vẫn sử dụng dữ liệu sẵn có trong Redux nếu tải bổ sung thất bại
      }
    };

    void fetchShowtimeDetail();

    return () => {
      isActive = false;
    };
  }, [selectedSeats.length, showtimeId]);

  const validateCouponCode = useCallback(
    async (rawCode: string, orderTotal: number) => {
      const normalizedCode = rawCode.trim().toUpperCase();

      if (!normalizedCode) {
        setCouponError('Vui lòng nhập mã giảm giá.');
        setCouponSuccess('');
        return;
      }

      if (orderTotal <= 0) {
        setCouponError('Giá trị đơn hàng không hợp lệ.');
        setCouponSuccess('');
        return;
      }

      setIsApplyingCoupon(true);
      setCouponError('');
      setCouponSuccess('');
      setBookingError(null);

      try {
        const response = await axiosClient.post<IApiResponse<ValidateCouponData>>(
          '/coupons/validate',
          {
            code: normalizedCode,
            totalPrice: orderTotal,
          }
        );

        const validated = response.data.data;
        setAppliedCoupon(validated);
        setCouponInput(validated.code);
        setCouponSuccess(
          `Đã áp dụng mã ${validated.code} (-${validated.discountPercent}%), tiết kiệm ${formatVnd(validated.discountAmount)}.`
        );

        dispatch(
          applyCoupon({
            code: validated.code,
            discountPercent: validated.discountPercent,
            maxDiscount: validated.discountAmount,
            expiresAt: '',
            isActive: true,
          })
        );
      } catch (error) {
        const apiError = error as NormalizedApiError;
        setAppliedCoupon(null);
        dispatch(applyCoupon(null));
        setCouponError(mapCouponErrorMessage(apiError));
      } finally {
        setIsApplyingCoupon(false);
      }
    },
    [dispatch]
  );

  // Nếu Redux đã lưu sẵn coupon từ lượt chọn trước, tự kiểm tra lại theo tạm tính hiện tại
  useEffect(() => {
    if (!coupon?.code || subtotal <= 0 || isBookingCompleted || isApplyingCoupon) {
      return;
    }
    if (
      appliedCoupon?.code === coupon.code &&
      appliedCoupon.totalPrice + appliedCoupon.discountAmount === subtotal
    ) {
      return;
    }
    void validateCouponCode(coupon.code, subtotal);
  }, [
    appliedCoupon,
    coupon?.code,
    isApplyingCoupon,
    isBookingCompleted,
    subtotal,
    validateCouponCode,
  ]);

  const movieInfo = useMemo<IMovie | null>(() => {
    if (showtimeDetail && isPopulatedMovie(showtimeDetail.movieId)) {
      return showtimeDetail.movieId;
    }
    return null;
  }, [showtimeDetail]);

  const roomInfo = useMemo<IRoom | null>(() => {
    if (showtimeDetail && isPopulatedRoom(showtimeDetail.roomId)) {
      return showtimeDetail.roomId;
    }
    return null;
  }, [showtimeDetail]);

  const displayMovieTitle = movieInfo?.title || movieTitle || 'Đang cập nhật';
  const displayRoomName = roomInfo?.name || roomName || 'Đang cập nhật';
  const displayStartTime = showtimeDetail?.startTime || startTime;
  const displayEndTime = showtimeDetail?.endTime || '';

  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalTotal = appliedCoupon
    ? Math.max(0, appliedCoupon.totalPrice)
    : subtotal;

  const hasPendingUnappliedCode =
    Boolean(couponInput.trim()) &&
    couponInput.trim().toUpperCase() !== appliedCoupon?.code;

  const handleCouponInputChange = (nextValue: string) => {
    setCouponInput(nextValue);
    setCouponError('');

    const normalizedNext = nextValue.trim().toUpperCase();
    if (appliedCoupon && normalizedNext !== appliedCoupon.code) {
      setAppliedCoupon(null);
      setCouponSuccess('');
      dispatch(applyCoupon(null));
    }
  };

  const handleApplyCouponSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isApplyingCoupon || isSubmitting) {
      return;
    }
    await validateCouponCode(couponInput, subtotal);
  };

  const handleRemoveCoupon = () => {
    setCouponInput('');
    setAppliedCoupon(null);
    setCouponError('');
    setCouponSuccess('');
    dispatch(applyCoupon(null));
  };

  const handleConfirmBooking = async () => {
    if (submitLockRef.current || isSubmitting || !showtimeId || sortedSeats.length === 0) {
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setBookingError(null);

    try {
      const payload = {
        showtimeId,
        seats: sortedSeats.map((seat) => ({ code: seat.code })),
        ...(appliedCoupon ? { couponCode: appliedCoupon.code } : {}),
      };

      await axiosClient.post<IApiResponse<IBooking>>('/bookings', payload);

      setIsBookingCompleted(true);
      dispatch(clearBooking());
      navigate('/my-tickets', { replace: true });
    } catch (error) {
      const apiError = error as NormalizedApiError;
      const mapped = mapBookingError(apiError);
      setBookingError(mapped);

      // Nếu lỗi 400 liên quan tới mã giảm giá, gỡ mã đang áp dụng để người dùng kiểm tra lại
      if (apiError.status === 400 && /mã giảm giá/i.test(apiError.message)) {
        setAppliedCoupon(null);
        setCouponSuccess('');
        setCouponError(apiError.message);
        dispatch(applyCoupon(null));
      }
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (isBookingCompleted) {
    return null;
  }

  // Bảo vệ khi F5 hoặc truy cập trực tiếp /booking/confirm mà không có suất chiếu hoặc ghế
  if (!showtimeId || selectedSeats.length === 0) {
    return (
      <section className="booking-confirm__empty" aria-label="Chưa có thông tin đặt vé">
        <div className="booking-confirm__empty-icon">
          <Ticket size={32} aria-hidden="true" />
        </div>
        <h1 className="booking-confirm__empty-title">
          Chưa có thông tin vé để thanh toán
        </h1>
        <p className="booking-confirm__empty-text">
          {!showtimeId
            ? 'Phiên đặt vé không tồn tại hoặc bạn vừa tải lại trang. Vui lòng chọn phim và suất chiếu trước khi thanh toán.'
            : 'Bạn chưa chọn ghế nào cho suất chiếu này. Vui lòng quay lại sơ đồ ghế hoặc danh sách phim.'}
        </p>
        <div className="booking-confirm__empty-actions">
          {showtimeId && (
            <Button
              variant="primary"
              onClick={() => navigate(`/booking/${showtimeId}`)}
            >
              <ArrowLeft size={16} />
              Quay lại chọn ghế
            </Button>
          )}
          <Button
            variant={showtimeId ? 'outline' : 'primary'}
            onClick={() => navigate('/movies')}
          >
            <Film size={16} />
            Quay lại danh sách phim
          </Button>
        </div>
      </section>
    );
  }

  const isSeatConflict = bookingError?.type === 'conflict';

  return (
    <div className="booking-confirm">
      <div className="booking-confirm__topbar">
        <Button
          variant="ghost"
          size="sm"
          disabled={isSubmitting}
          onClick={() => navigate(`/booking/${showtimeId}`)}
        >
          <ArrowLeft size={16} />
          Quay lại chọn ghế
        </Button>
        <Badge variant="info">Bước 2 / 2: Xác nhận &amp; Thanh toán</Badge>
      </div>

      <header className="booking-confirm__header">
        <h1 className="booking-confirm__title">Xác nhận đặt vé &amp; Thanh toán</h1>
        <p className="booking-confirm__subtitle">
          Kiểm tra kỹ thông tin suất chiếu, vị trí ghế và mã ưu đãi trước khi xác nhận đặt vé.
        </p>
      </header>

      {bookingError && (
        <div
          role="alert"
          className={`booking-confirm__alert ${
            isSeatConflict
              ? 'booking-confirm__alert--conflict'
              : 'booking-confirm__alert--error'
          }`}
        >
          <div className="booking-confirm__alert-icon">
            <AlertTriangle size={22} aria-hidden="true" />
          </div>
          <div className="booking-confirm__alert-body">
            <p className="booking-confirm__alert-title">
              {isSeatConflict
                ? 'Ghế đã có người đặt (409)'
                : bookingError.type === 'auth'
                  ? 'Yêu cầu xác thực lại'
                  : bookingError.type === 'timeout'
                    ? 'Hết thời gian phản hồi'
                    : 'Không thể hoàn tất đặt vé'}
            </p>
            <p className="booking-confirm__alert-message">{bookingError.message}</p>
            <div className="booking-confirm__alert-actions">
              {isSeatConflict && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => navigate(`/booking/${showtimeId}`)}
                >
                  <ArrowLeft size={16} />
                  Chọn lại ghế ngay
                </Button>
              )}
              {bookingError.type === 'auth' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/login')}
                >
                  Đăng nhập lại
                </Button>
              )}
              {bookingError.type === 'timeout' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/my-tickets')}
                >
                  Kiểm tra Vé của tôi
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="booking-confirm__layout">
        <div className="booking-confirm__main">
          {/* Thông tin phim & suất chiếu */}
          <section className="booking-confirm__card" aria-labelledby="confirm-showtime-heading">
            <h2 id="confirm-showtime-heading" className="booking-confirm__card-title">
              <Film size={18} aria-hidden="true" />
              Thông tin suất chiếu
            </h2>

            <div className="booking-confirm__movie">
              <img
                src={movieInfo?.posterUrl || FALLBACK_POSTER}
                alt={`Poster phim ${displayMovieTitle}`}
                className="booking-confirm__poster"
                onError={(event) => {
                  event.currentTarget.src = FALLBACK_POSTER;
                }}
              />

              <div className="booking-confirm__movie-details">
                <div className="booking-confirm__movie-head">
                  <h3 className="booking-confirm__movie-title">{displayMovieTitle}</h3>
                  {movieInfo?.duration ? (
                    <Badge variant="default">{movieInfo.duration} phút</Badge>
                  ) : null}
                </div>

                {movieInfo?.genres && movieInfo.genres.length > 0 && (
                  <div className="booking-confirm__genres">
                    {movieInfo.genres.slice(0, 3).map((genre) => (
                      <Badge key={genre} variant="default">
                        {genre}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="booking-confirm__meta-grid">
                  <div className="booking-confirm__meta-item">
                    <MapPin size={16} aria-hidden="true" />
                    <span>Phòng chiếu:</span>
                    <strong className="booking-confirm__meta-value">
                      {displayRoomName}
                    </strong>
                  </div>
                  <div className="booking-confirm__meta-item">
                    <Calendar size={16} aria-hidden="true" />
                    <span>Ngày chiếu:</span>
                    <strong className="booking-confirm__meta-value">
                      {formatShowDate(displayStartTime)}
                    </strong>
                  </div>
                  <div className="booking-confirm__meta-item">
                    <Clock size={16} aria-hidden="true" />
                    <span>Giờ chiếu:</span>
                    <strong className="booking-confirm__meta-value">
                      {formatShowTime(displayStartTime)}
                      {displayEndTime ? ` – ${formatShowTime(displayEndTime)}` : ''}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Danh sách ghế đã chọn */}
          <section className="booking-confirm__card" aria-labelledby="confirm-seats-heading">
            <div className="booking-confirm__card-header">
              <h2 id="confirm-seats-heading" className="booking-confirm__card-title">
                <Ticket size={18} aria-hidden="true" />
                Chi tiết ghế đã chọn ({sortedSeats.length} ghế)
              </h2>
              <Button
                variant="ghost"
                size="sm"
                disabled={isSubmitting}
                onClick={() => navigate(`/booking/${showtimeId}`)}
              >
                Thay đổi ghế
              </Button>
            </div>

            <div className="booking-confirm__seat-list">
              {sortedSeats.map((seat) => (
                <div key={seat.code} className="booking-confirm__seat-row">
                  <div className="booking-confirm__seat-left">
                    <span
                      className={`booking-confirm__seat-code ${
                        seat.type === 'vip' ? 'booking-confirm__seat-code--vip' : ''
                      }`}
                    >
                      {seat.code}
                    </span>
                    <Badge variant={seat.type === 'vip' ? 'warning' : 'default'}>
                      {seat.type === 'vip' ? 'Ghế VIP' : 'Ghế thường'}
                    </Badge>
                  </div>
                  <span className="booking-confirm__seat-price">
                    {formatVnd(seat.price)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Thông tin người đặt vé */}
          <section className="booking-confirm__card" aria-labelledby="confirm-user-heading">
            <h2 id="confirm-user-heading" className="booking-confirm__card-title">
              <User size={18} aria-hidden="true" />
              Thông tin người đặt vé
            </h2>

            <div className="booking-confirm__user-grid">
              <div className="booking-confirm__user-item">
                <span className="booking-confirm__user-label">
                  <User size={15} aria-hidden="true" />
                  Họ và tên
                </span>
                <span className="booking-confirm__user-value">
                  {user?.name || 'Đang cập nhật'}
                </span>
              </div>
              <div className="booking-confirm__user-item">
                <span className="booking-confirm__user-label">
                  <Mail size={15} aria-hidden="true" />
                  Email nhận vé
                </span>
                <span className="booking-confirm__user-value">
                  {user?.email || 'Đang cập nhật'}
                </span>
              </div>
            </div>
          </section>

          {/* Mã giảm giá */}
          <section className="booking-confirm__card" aria-labelledby="confirm-coupon-heading">
            <h2 id="confirm-coupon-heading" className="booking-confirm__card-title">
              <Tag size={18} aria-hidden="true" />
              Mã giảm giá (Coupon)
            </h2>

            <form
              onSubmit={handleApplyCouponSubmit}
              className="booking-confirm__coupon-form"
              noValidate
            >
              <div className="booking-confirm__coupon-input-wrap">
                <Input
                  aria-label="Nhập mã giảm giá"
                  placeholder="Nhập mã giảm giá (ví dụ: GIAM20)"
                  value={couponInput}
                  onChange={(event) => handleCouponInputChange(event.target.value)}
                  disabled={isApplyingCoupon || isSubmitting}
                  error={couponError || undefined}
                  className="booking-confirm__coupon-input"
                />
              </div>

              <div className="booking-confirm__coupon-actions">
                <Button
                  type="submit"
                  variant="secondary"
                  isLoading={isApplyingCoupon}
                  disabled={
                    isSubmitting ||
                    isApplyingCoupon ||
                    !couponInput.trim() ||
                    couponInput.trim().toUpperCase() === appliedCoupon?.code
                  }
                >
                  Áp dụng
                </Button>
                {appliedCoupon && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSubmitting || isApplyingCoupon}
                    onClick={handleRemoveCoupon}
                  >
                    <X size={16} />
                    Gỡ mã
                  </Button>
                )}
              </div>
            </form>

            {couponSuccess && appliedCoupon && (
              <div className="booking-confirm__coupon-feedback booking-confirm__coupon-feedback--success">
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>{couponSuccess}</span>
              </div>
            )}

            {hasPendingUnappliedCode && !couponError && (
              <p className="booking-confirm__coupon-hint">
                Bạn đã nhập mã mới — nhấn nút <strong>Áp dụng</strong> để xác thực và tính giảm giá.
              </p>
            )}
          </section>
        </div>

        {/* Cột phải: Tóm tắt thanh toán */}
        <aside className="booking-confirm__sidebar" aria-label="Tóm tắt thanh toán">
          <div className="booking-confirm__summary">
            <h2 className="booking-confirm__summary-title">
              <CreditCard size={18} aria-hidden="true" />
              Tóm tắt thanh toán
            </h2>

            <div className="booking-confirm__summary-rows">
              {seatSummary.normalCount > 0 && (
                <div className="booking-confirm__summary-row">
                  <span>Ghế thường ({seatSummary.normalCount} ghế)</span>
                  <span>{formatVnd(seatSummary.normalTotal)}</span>
                </div>
              )}

              {seatSummary.vipCount > 0 && (
                <div className="booking-confirm__summary-row">
                  <span>Ghế VIP ({seatSummary.vipCount} ghế)</span>
                  <span>{formatVnd(seatSummary.vipTotal)}</span>
                </div>
              )}

              <div className="booking-confirm__summary-row booking-confirm__summary-row--subtotal">
                <span>Tạm tính</span>
                <strong>{formatVnd(subtotal)}</strong>
              </div>

              <div className="booking-confirm__summary-row">
                <span>
                  Giảm giá
                  {appliedCoupon ? ` (${appliedCoupon.code})` : ''}
                </span>
                <span
                  className={
                    discountAmount > 0 ? 'booking-confirm__discount-value' : ''
                  }
                >
                  {discountAmount > 0 ? `-${formatVnd(discountAmount)}` : '0đ'}
                </span>
              </div>
            </div>

            <div className="booking-confirm__summary-total">
              <span className="booking-confirm__total-label">Tổng thanh toán</span>
              <span className="booking-confirm__total-value">
                {formatVnd(finalTotal)}
              </span>
            </div>

            <div className="booking-confirm__notice">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                Ghế chỉ được giữ chắc chắn sau khi bạn xác nhận đặt vé thành công. Vé có mã QR sẽ hiển thị ngay tại mục Vé của tôi.
              </span>
            </div>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isSubmitting}
              disabled={isSubmitting || isApplyingCoupon || isSeatConflict}
              onClick={handleConfirmBooking}
            >
              <CheckCircle2 size={18} />
              {isSubmitting ? 'Đang xác nhận đặt vé...' : 'Xác nhận đặt vé'}
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
};
