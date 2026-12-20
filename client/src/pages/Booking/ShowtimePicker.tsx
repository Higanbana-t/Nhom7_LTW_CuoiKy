import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarX2 } from 'lucide-react';
import axiosClient, { type NormalizedApiError } from '../../api/axiosClient';
import { Badge } from '../../components/common/Badge';
import type { IApiResponse, IRoom, IShowtime } from '../../types';
import './ShowtimePicker.css';

export interface ShowtimeNoticePayload {
  title: string;
  message: string;
}

interface ShowtimePickerProps {
  showtimes: IShowtime[];
  onNotify: (notice: ShowtimeNoticePayload) => void;
}

interface DayOption {
  dateKey: string;
  weekdayLabel: string;
  shortDate: string;
  hasShowtimes: boolean;
}

interface RoomShowtimeGroup {
  room: IRoom;
  items: IShowtime[];
}

interface ShowtimeSeatsPayload {
  showtimeId: string;
  bookedSeats: string[];
}

const BOOKING_CUTOFF_MS = 5 * 60 * 1000;
const DAY_COUNT = 7;

const WEEKDAY_NAMES = [
  'Chủ nhật',
  'Thứ 2',
  'Thứ 3',
  'Thứ 4',
  'Thứ 5',
  'Thứ 6',
  'Thứ 7',
];

const toLocalDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatTimeHHMM = (isoString: string): string => {
  const date = new Date(isoString);
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

const formatVnd = (amount: number): string =>
  `${new Intl.NumberFormat('vi-VN').format(amount)}đ`;

const isPopulatedRoom = (roomId: string | IRoom): roomId is IRoom =>
  typeof roomId === 'object' && roomId !== null && '_id' in roomId;

export const ShowtimePicker = ({ showtimes, onNotify }: ShowtimePickerProps) => {
  const navigate = useNavigate();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [checkingShowtimeId, setCheckingShowtimeId] = useState<string | null>(null);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNowMs(Date.now());
    }, 15000);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  const showtimesByDate = useMemo(() => {
    const grouped = new Map<string, IShowtime[]>();

    for (const item of showtimes) {
      const start = new Date(item.startTime);
      if (Number.isNaN(start.getTime())) {
        continue;
      }
      const key = toLocalDateKey(start);
      const list = grouped.get(key) ?? [];
      list.push(item);
      grouped.set(key, list);
    }

    return grouped;
  }, [showtimes]);

  const dayOptions = useMemo<DayOption[]>(() => {
    const baseDate = new Date();
    baseDate.setHours(0, 0, 0, 0);

    return Array.from({ length: DAY_COUNT }, (_, index) => {
      const current = new Date(baseDate);
      current.setDate(baseDate.getDate() + index);
      const dateKey = toLocalDateKey(current);
      const dayNumber = String(current.getDate()).padStart(2, '0');
      const monthNumber = String(current.getMonth() + 1).padStart(2, '0');

      return {
        dateKey,
        weekdayLabel: index === 0 ? 'Hôm nay' : WEEKDAY_NAMES[current.getDay()],
        shortDate: `${dayNumber}/${monthNumber}`,
        hasShowtimes: (showtimesByDate.get(dateKey)?.length ?? 0) > 0,
      };
    });
  }, [showtimesByDate]);

  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => dayOptions[0].dateKey);

  useEffect(() => {
    const firstAvailableDay = dayOptions.find((day) => day.hasShowtimes);
    if (firstAvailableDay) {
      setSelectedDateKey(firstAvailableDay.dateKey);
    } else if (dayOptions.length > 0) {
      setSelectedDateKey(dayOptions[0].dateKey);
    }
  }, [dayOptions]);

  const roomGroups = useMemo<RoomShowtimeGroup[]>(() => {
    const dailyShowtimes = showtimesByDate.get(selectedDateKey) ?? [];
    const map = new Map<string, RoomShowtimeGroup>();

    for (const showtime of dailyShowtimes) {
      if (!isPopulatedRoom(showtime.roomId)) {
        continue;
      }

      const room = showtime.roomId;
      const existing = map.get(room._id);
      if (existing) {
        existing.items.push(showtime);
      } else {
        map.set(room._id, {
          room,
          items: [showtime],
        });
      }
    }

    return Array.from(map.values());
  }, [selectedDateKey, showtimesByDate]);

  const handleSelectShowtime = async (showtime: IShowtime, room: IRoom) => {
    const totalSeats = room.rows * room.cols;
    const startMs = new Date(showtime.startTime).getTime();
    const diffMs = startMs - Date.now();

    if (diffMs <= 0) {
      onNotify({
        title: 'Suất chiếu đã bắt đầu',
        message: 'Suất chiếu này đã bắt đầu, vui lòng chọn suất chiếu khác.',
      });
      return;
    }

    if (diffMs < BOOKING_CUTOFF_MS) {
      setCheckingShowtimeId(showtime._id);
      try {
        const response = await axiosClient.get<IApiResponse<ShowtimeSeatsPayload>>(
          `/showtimes/${showtime._id}/seats`
        );
        const latestBooked = response.data.data.bookedSeats ?? showtime.bookedSeats;
        const availableSeats = Math.max(0, totalSeats - latestBooked.length);

        if (availableSeats === 0) {
          onNotify({
            title: 'Thông báo suất chiếu',
            message: 'Suất chiếu này hiện đã hết ghế. Vui lòng chọn suất chiếu khác.',
          });
          return;
        }

        onNotify({
          title: 'Thông báo suất chiếu',
          message: `Suất chiếu sẽ chuẩn bị bắt đầu, hãy đến rạp và đặt vé trực tiếp bộ phim, đang có ${availableSeats} chỗ ngồi. Cảm ơn`,
        });
      } catch (error) {
        const apiError = error as NormalizedApiError;
        const fallbackAvailable = Math.max(0, totalSeats - showtime.bookedSeats.length);
        onNotify({
          title: 'Thông báo suất chiếu',
          message:
            apiError.status === 404
              ? 'Không tìm thấy thông tin suất chiếu này.'
              : `Suất chiếu sẽ chuẩn bị bắt đầu, hãy đến rạp và đặt vé trực tiếp bộ phim, đang có ${fallbackAvailable} chỗ ngồi. Cảm ơn`,
        });
      } finally {
        setCheckingShowtimeId(null);
      }
      return;
    }

    navigate(`/booking/${showtime._id}`);
  };

  if (showtimes.length === 0) {
    return (
      <div className="showtime-picker__empty">
        <CalendarX2 size={28} />
        <p className="showtime-picker__empty-text">
          Phim hiện chưa có lịch chiếu khả dụng trong 7 ngày tới.
        </p>
      </div>
    );
  }

  return (
    <div className="showtime-picker">
      <div
        className="showtime-picker__dates"
        role="tablist"
        aria-label="Chọn ngày chiếu"
      >
        {dayOptions.map((day) => {
          const isActive = day.dateKey === selectedDateKey;
          const btnClasses = [
            'showtime-picker__date-btn',
            isActive ? 'showtime-picker__date-btn--active' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={day.dateKey}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={btnClasses}
              onClick={() => setSelectedDateKey(day.dateKey)}
            >
              <span className="showtime-picker__date-weekday">{day.weekdayLabel}</span>
              <span className="showtime-picker__date-day">{day.shortDate}</span>
              <span
                aria-hidden="true"
                className={
                  day.hasShowtimes
                    ? 'showtime-picker__date-dot'
                    : 'showtime-picker__date-dot showtime-picker__date-dot--empty'
                }
              />
            </button>
          );
        })}
      </div>

      {roomGroups.length === 0 ? (
        <div className="showtime-picker__empty">
          <CalendarX2 size={26} />
          <p className="showtime-picker__empty-text">
            Không có suất chiếu nào trong ngày đã chọn. Vui lòng chọn ngày khác.
          </p>
        </div>
      ) : (
        <div className="showtime-picker__rooms">
          {roomGroups.map(({ room, items }) => (
            <div key={room._id} className="showtime-picker__room-card">
              <div className="showtime-picker__room-header">
                <h3 className="showtime-picker__room-name">{room.name}</h3>
                <div className="showtime-picker__room-prices">
                  <Badge variant="default">Thường: {formatVnd(room.normalPrice)}</Badge>
                  <Badge variant="warning">VIP: {formatVnd(room.vipPrice)}</Badge>
                </div>
              </div>

              <div className="showtime-picker__slots">
                {items.map((showtime) => {
                  const totalSeats = room.rows * room.cols;
                  const availableSeats = Math.max(
                    0,
                    totalSeats - showtime.bookedSeats.length
                  );
                  const diffMs = new Date(showtime.startTime).getTime() - nowMs;
                  const isStarted = diffMs <= 0;
                  const isSoldOut = availableSeats === 0;
                  const isNearCutoff = !isStarted && !isSoldOut && diffMs < BOOKING_CUTOFF_MS;
                  const isChecking = checkingShowtimeId === showtime._id;

                  const slotClasses = [
                    'showtime-picker__slot-btn',
                    isNearCutoff ? 'showtime-picker__slot-btn--cutoff' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  let statusText = `Còn ${availableSeats}/${totalSeats} ghế`;
                  if (isChecking) {
                    statusText = 'Đang kiểm tra...';
                  } else if (isSoldOut) {
                    statusText = 'Hết ghế';
                  } else if (isStarted) {
                    statusText = 'Đã bắt đầu';
                  } else if (isNearCutoff) {
                    statusText = `Sắp chiếu (${availableSeats} ghế)`;
                  }

                  return (
                    <button
                      key={showtime._id}
                      type="button"
                      disabled={isSoldOut || isStarted || isChecking}
                      className={slotClasses}
                      onClick={() => void handleSelectShowtime(showtime, room)}
                    >
                      <span className="showtime-picker__slot-time">
                        {formatTimeHHMM(showtime.startTime)}
                      </span>
                      <span className="showtime-picker__slot-status">{statusText}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};