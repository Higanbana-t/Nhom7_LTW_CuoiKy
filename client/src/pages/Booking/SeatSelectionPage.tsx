import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Ticket,
  X,
} from 'lucide-react';
import axiosClient, { type NormalizedApiError } from '../../api/axiosClient';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Spinner } from '../../components/common/Spinner';
import type { RootState } from '../../store/store';
import {
  clearBooking,
  initBookingSession,
  MAX_SEATS_PER_BOOKING,
  removeConflictSeats,
  toggleSeat,
} from '../../store/bookingSlice';
import type {
  IApiResponse,
  IMovie,
  IRoom,
  ISeatSelection,
  IShowtime,
} from '../../types';
import { CountdownTimer } from './CountdownTimer';
import { SeatMap } from './SeatMap';
import './SeatSelectionPage.css';

interface ShowtimeSeatsPayload {
  showtimeId: string;
  bookedSeats: string[];
}

interface AlertModalState {
  isOpen: boolean;
  title: string;
  message: string;
  redirectOnClose: boolean;
}

const POLLING_INTERVAL_MS = 5000;
const HOLD_DURATION_SECONDS = 300;
const BOOKING_CUTOFF_MS = 5 * 60 * 1000;

const FALLBACK_POSTER =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='300' viewBox='0 0 200 300'><rect width='200' height='300' fill='%231e293b'/><text x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='14'>Mini Cinema</text></svg>";

const formatVnd = (amount: number): string =>
  `${new Intl.NumberFormat('vi-VN').format(amount)}đ`;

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

export const SeatSelectionPage = () => {
  const params = useParams<{ showtimeId?: string; id?: string }>();
  const showtimeId = params.showtimeId ?? params.id;
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const selectedSeats = useSelector(
    (state: RootState) => state.booking.selectedSeats
  );
  const selectedSeatsRef = useRef<ISeatSelection[]>(selectedSeats);

  useEffect(() => {
    selectedSeatsRef.current = selectedSeats;
  }, [selectedSeats]);

  const [showtime, setShowtime] = useState<IShowtime | null>(null);
  const [bookedSeats, setBookedSeats] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const [alertModal, setAlertModal] = useState<AlertModalState>({
    isOpen: false,
    title: '',
    message: '',
    redirectOnClose: false,
  });

  const movie = useMemo<IMovie | null>(() => {
    if (!showtime || !isPopulatedMovie(showtime.movieId)) {
      return null;
    }
    return showtime.movieId;
  }, [showtime]);

  const room = useMemo<IRoom | null>(() => {
    if (!showtime || !isPopulatedRoom(showtime.roomId)) {
      return null;
    }
    return showtime.roomId;
  }, [showtime]);

  useEffect(() => {
    if (!showtimeId) {
      setErrorMessage('Không tìm thấy mã suất chiếu hợp lệ.');
      setLoading(false);
      return undefined;
    }

    let isActive = true;

    const fetchShowtimeDetail = async () => {
      setLoading(true);
      setErrorMessage('');
      setIsExpired(false);

      try {
        const response = await axiosClient.get<IApiResponse<IShowtime>>(
          `/showtimes/${showtimeId}`
        );

        if (!isActive) {
          return;
        }

        const fetchedShowtime = response.data.data;

        if (
          !isPopulatedMovie(fetchedShowtime.movieId) ||
          !isPopulatedRoom(fetchedShowtime.roomId)
        ) {
          setErrorMessage('Dữ liệu phòng chiếu hoặc phim chưa đầy đủ.');
          return;
        }

        const fetchedMovie = fetchedShowtime.movieId;
        const fetchedRoom = fetchedShowtime.roomId;
        const latestBooked = fetchedShowtime.bookedSeats ?? [];

        setShowtime(fetchedShowtime);
        setBookedSeats(latestBooked);

        dispatch(
          initBookingSession({
            showtimeId: fetchedShowtime._id,
            movieTitle: fetchedMovie.title,
            roomName: fetchedRoom.name,
            startTime: fetchedShowtime.startTime,
          })
        );

        if (latestBooked.length > 0) {
          dispatch(removeConflictSeats(latestBooked));
        }

        const diffMs = new Date(fetchedShowtime.startTime).getTime() - Date.now();
        if (diffMs < BOOKING_CUTOFF_MS) {
          const totalSeats = fetchedRoom.rows * fetchedRoom.cols;
          const availableSeats = Math.max(0, totalSeats - latestBooked.length);

          setIsExpired(true);
          setAlertModal({
            isOpen: true,
            title: 'Thông báo suất chiếu',
            message:
              diffMs <= 0
                ? 'Suất chiếu này đã bắt đầu. Vui lòng chọn suất chiếu khác.'
                : `Suất chiếu sẽ chuẩn bị bắt đầu, hãy đến rạp và đặt vé trực tiếp bộ phim, đang có ${availableSeats} chỗ ngồi. Cảm ơn`,
            redirectOnClose: true,
          });
        }
      } catch (error) {
        if (!isActive) {
          return;
        }
        const apiError = error as NormalizedApiError;
        setErrorMessage(apiError.message || 'Không thể tải thông tin suất chiếu.');
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void fetchShowtimeDetail();

    return () => {
      isActive = false;
    };
  }, [dispatch, showtimeId]);

  useEffect(() => {
    if (!showtimeId || loading || Boolean(errorMessage) || isExpired) {
      return undefined;
    }

    let isMounted = true;

    const pollBookedSeats = async () => {
      try {
        const response = await axiosClient.get<IApiResponse<ShowtimeSeatsPayload>>(
          `/showtimes/${showtimeId}/seats`
        );

        if (!isMounted) {
          return;
        }

        const latestBooked = response.data.data.bookedSeats ?? [];
        setBookedSeats(latestBooked);

        if (latestBooked.length > 0 && selectedSeatsRef.current.length > 0) {
          const bookedSet = new Set(latestBooked);
          const conflictedSeats = selectedSeatsRef.current.filter((seat) =>
            bookedSet.has(seat.code)
          );

          if (conflictedSeats.length > 0) {
            dispatch(removeConflictSeats(latestBooked));
            const conflictedCodes = conflictedSeats
              .map((seat) => seat.code)
              .join(', ');
            setAlertModal({
              isOpen: true,
              title: 'Ghế vừa được đặt',
              message: `Ghế ${conflictedCodes} vừa được khách hàng khác đặt. Hệ thống đã tự động cập nhật lại sơ đồ ghế cho bạn.`,
              redirectOnClose: false,
            });
          }
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời trong chu kỳ polling tiếp theo
      }
    };

    const intervalId = window.setInterval(() => {
      void pollBookedSeats();
    }, POLLING_INTERVAL_MS);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [dispatch, errorMessage, isExpired, loading, showtimeId]);

  const handleToggleSeat = useCallback(
    (seat: ISeatSelection) => {
      if (isExpired) {
        return;
      }

      const isAlreadySelected = selectedSeats.some(
        (item) => item.code === seat.code
      );

      if (!isAlreadySelected && selectedSeats.length >= MAX_SEATS_PER_BOOKING) {
        setAlertModal({
          isOpen: true,
          title: 'Giới hạn số lượng ghế',
          message: `Bạn chỉ được chọn tối đa ${MAX_SEATS_PER_BOOKING} ghế cho mỗi lần đặt vé.`,
          redirectOnClose: false,
        });
        return;
      }

      dispatch(toggleSeat(seat));
    },
    [dispatch, isExpired, selectedSeats]
  );

  const handleTimerExpire = useCallback(() => {
    setIsExpired(true);
    dispatch(clearBooking());
    setAlertModal({
      isOpen: true,
      title: 'Hết thời gian giữ ghế',
      message:
        'Đã hết thời gian 5 phút giữ ghế. Vui lòng chọn lại suất chiếu và ghế ngồi.',
      redirectOnClose: true,
    });
  }, [dispatch]);

  const handleCloseModal = useCallback(() => {
    const shouldRedirect = alertModal.redirectOnClose;
    setAlertModal((prev) => ({ ...prev, isOpen: false }));

    if (shouldRedirect) {
      navigate(movie ? `/movies/${movie._id}` : '/movies');
    }
  }, [alertModal.redirectOnClose, movie, navigate]);

  const sortedSelectedSeats = useMemo(
    () =>
      [...selectedSeats].sort((a, b) =>
        a.code.localeCompare(b.code, 'en', { numeric: true })
      ),
    [selectedSeats]
  );

  const totalPrice = useMemo(
    () => selectedSeats.reduce((sum, seat) => sum + seat.price, 0),
    [selectedSeats]
  );

  const handleProceedToCheckout = () => {
    if (selectedSeats.length === 0 || isExpired) {
      return;
    }
    navigate('/booking/confirm');
  };

  if (loading) {
    return <Spinner label="Đang tải sơ đồ ghế..." size="lg" />;
  }

  if (errorMessage || !showtime || !movie || !room) {
    return (
      <section className="seat-selection-error">
        <p className="seat-selection-error__message">
          {errorMessage || 'Không tìm thấy thông tin suất chiếu.'}
        </p>
        <Button variant="outline" onClick={() => navigate('/movies')}>
          <ArrowLeft size={16} />
          Quay lại danh sách phim
        </Button>
      </section>
    );
  }

  return (
    <div className="seat-selection-page">
      <div className="seat-selection-page__topbar">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/movies/${movie._id}`)}
        >
          <ArrowLeft size={16} />
          Chọn suất chiếu khác
        </Button>

        <CountdownTimer
          durationSeconds={HOLD_DURATION_SECONDS}
          isPaused={isExpired}
          onExpire={handleTimerExpire}
        />
      </div>

      <div className="seat-selection-layout">
        <section
          className="seat-selection-main"
          aria-label="Khu vực chọn ghế phòng chiếu"
        >
          <SeatMap
            room={room}
            bookedSeats={bookedSeats}
            selectedSeats={selectedSeats}
            onToggleSeat={handleToggleSeat}
            disabled={isExpired}
          />
        </section>

        <aside
          className="seat-selection-summary"
          aria-label="Tóm tắt thông tin đặt vé"
        >
          <div className="seat-selection-summary__movie">
            <img
              src={movie.posterUrl || FALLBACK_POSTER}
              alt={`Poster phim ${movie.title}`}
              className="seat-selection-summary__poster"
              onError={(event) => {
                event.currentTarget.src = FALLBACK_POSTER;
              }}
            />
            <div className="seat-selection-summary__movie-info">
              <h1 className="seat-selection-summary__movie-title">
                {movie.title}
              </h1>
              <div>
                <Badge variant="default">{movie.duration} phút</Badge>
              </div>
            </div>
          </div>

          <div className="seat-selection-summary__meta-list">
            <div className="seat-selection-summary__meta-item">
              <MapPin size={16} />
              <span>Phòng chiếu:</span>
              <span className="seat-selection-summary__meta-value">
                {room.name}
              </span>
            </div>
            <div className="seat-selection-summary__meta-item">
              <Calendar size={16} />
              <span>Ngày chiếu:</span>
              <span className="seat-selection-summary__meta-value">
                {formatShowDate(showtime.startTime)}
              </span>
            </div>
            <div className="seat-selection-summary__meta-item">
              <Clock size={16} />
              <span>Giờ chiếu:</span>
              <span className="seat-selection-summary__meta-value">
                {formatShowTime(showtime.startTime)}
              </span>
            </div>
          </div>

          <div className="seat-selection-summary__seats-box">
            <div className="seat-selection-summary__seats-header">
              <span>
                Ghế đã chọn ({selectedSeats.length}/{MAX_SEATS_PER_BOOKING})
              </span>
            </div>

            {sortedSelectedSeats.length === 0 ? (
              <p className="seat-selection-summary__empty-seats">
                Vui lòng chọn ít nhất 1 ghế trên sơ đồ bên cạnh.
              </p>
            ) : (
              <div className="seat-selection-summary__seat-tags">
                {sortedSelectedSeats.map((seat) => (
                  <span
                    key={seat.code}
                    className={
                      seat.type === 'vip'
                        ? 'seat-selection-summary__seat-tag seat-selection-summary__seat-tag--vip'
                        : 'seat-selection-summary__seat-tag'
                    }
                  >
                    <span>
                      {seat.code} ({seat.type === 'vip' ? 'VIP' : 'Thường'})
                    </span>
                    <button
                      type="button"
                      aria-label={`Bỏ chọn ghế ${seat.code}`}
                      className="seat-selection-summary__seat-remove"
                      onClick={() => dispatch(toggleSeat(seat))}
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="seat-selection-summary__total-row">
            <span className="seat-selection-summary__total-label">
              Tạm tính:
            </span>
            <span className="seat-selection-summary__total-value">
              {formatVnd(totalPrice)}
            </span>
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={selectedSeats.length === 0 || isExpired}
            onClick={handleProceedToCheckout}
          >
            <Ticket size={18} />
            Tiếp tục thanh toán
          </Button>
        </aside>
      </div>

      <Modal
        isOpen={alertModal.isOpen}
        onClose={handleCloseModal}
        title={alertModal.title}
      >
        <div className="seat-selection-modal">
          <p className="seat-selection-modal__text">{alertModal.message}</p>
          <div className="seat-selection-modal__actions">
            <Button variant="primary" onClick={handleCloseModal}>
              {alertModal.redirectOnClose ? 'Quay lại trang phim' : 'Đã hiểu'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};