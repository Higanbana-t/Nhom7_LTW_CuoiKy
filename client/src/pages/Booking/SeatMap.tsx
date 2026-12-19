import { useMemo } from 'react';
import type { IRoom, ISeatSelection, SeatType } from '../../types';
import './SeatMap.css';

interface SeatMapProps {
  room: IRoom;
  bookedSeats: string[];
  selectedSeats: ISeatSelection[];
  onToggleSeat: (seat: ISeatSelection) => void;
  disabled?: boolean;
}

const formatVnd = (amount: number): string =>
  `${new Intl.NumberFormat('vi-VN').format(amount)}đ`;

export const SeatMap = ({
  room,
  bookedSeats,
  selectedSeats,
  onToggleSeat,
  disabled = false,
}: SeatMapProps) => {
  const vipRowSet = useMemo(
    () => new Set(room.vipRows.map((row) => row.trim().toUpperCase())),
    [room.vipRows]
  );

  const bookedSeatSet = useMemo(() => new Set(bookedSeats), [bookedSeats]);

  const selectedSeatSet = useMemo(
    () => new Set(selectedSeats.map((seat) => seat.code)),
    [selectedSeats]
  );

  const seatRows = useMemo(() => {
    const rowCount = Math.max(0, room.rows);
    const colCount = Math.max(0, room.cols);

    return Array.from({ length: rowCount }, (_, rowIndex) => {
      const rowLabel = String.fromCharCode(65 + rowIndex);
      const isVipRow = vipRowSet.has(rowLabel);
      const seatType: SeatType = isVipRow ? 'vip' : 'normal';
      const seatPrice = isVipRow ? room.vipPrice : room.normalPrice;

      const seats = Array.from({ length: colCount }, (__, colIndex) => {
        const colNumber = colIndex + 1;
        const code = `${rowLabel}${colNumber}`;
        return {
          code,
          type: seatType,
          price: seatPrice,
        };
      });

      return {
        rowLabel,
        isVipRow,
        seats,
      };
    });
  }, [room.rows, room.cols, room.normalPrice, room.vipPrice, vipRowSet]);

  return (
    <div className="seat-map">
      <div className="seat-map__viewport">
        <div className="seat-map__stage">
          <div className="seat-map__screen" aria-hidden="true">
            <div className="seat-map__screen-bar" />
            <span className="seat-map__screen-label">Màn hình</span>
          </div>

          <div className="seat-map__grid" role="group" aria-label="Sơ đồ ghế phòng chiếu">
            {seatRows.map(({ rowLabel, seats }) => (
              <div key={rowLabel} className="seat-map__row">
                <span className="seat-map__row-label" aria-hidden="true">
                  {rowLabel}
                </span>

                <div className="seat-map__seats">
                  {seats.map((seat) => {
                    const isBooked = bookedSeatSet.has(seat.code);
                    const isSelected = selectedSeatSet.has(seat.code);
                    const isVip = seat.type === 'vip';

                    const seatClasses = [
                      'seat-map__seat',
                      isVip ? 'seat-map__seat--vip' : '',
                      isSelected ? 'seat-map__seat--selected' : '',
                      isBooked ? 'seat-map__seat--booked' : '',
                    ]
                      .filter(Boolean)
                      .join(' ');

                    const typeLabel = isVip ? 'Ghế VIP' : 'Ghế thường';
                    const statusLabel = isBooked
                      ? 'Đã đặt'
                      : isSelected
                        ? 'Đang chọn'
                        : 'Còn trống';

                    return (
                      <button
                        key={seat.code}
                        type="button"
                        disabled={disabled || isBooked}
                        aria-pressed={isSelected}
                        aria-label={`Ghế ${seat.code}, ${typeLabel}, ${formatVnd(seat.price)}, ${statusLabel}`}
                        title={`${seat.code} • ${typeLabel} (${formatVnd(seat.price)})`}
                        className={seatClasses}
                        onClick={() => onToggleSeat(seat)}
                      >
                        {seat.code}
                      </button>
                    );
                  })}
                </div>

                <span className="seat-map__row-label" aria-hidden="true">
                  {rowLabel}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="seat-map__legend" aria-label="Chú thích trạng thái ghế">
        <div className="seat-map__legend-item">
          <span className="seat-map__legend-swatch" aria-hidden="true" />
          <span>Ghế thường ({formatVnd(room.normalPrice)})</span>
        </div>
        <div className="seat-map__legend-item">
          <span
            className="seat-map__legend-swatch seat-map__legend-swatch--vip"
            aria-hidden="true"
          />
          <span>Ghế VIP ({formatVnd(room.vipPrice)})</span>
        </div>
        <div className="seat-map__legend-item">
          <span
            className="seat-map__legend-swatch seat-map__legend-swatch--selected"
            aria-hidden="true"
          />
          <span>Đang chọn</span>
        </div>
        <div className="seat-map__legend-item">
          <span
            className="seat-map__legend-swatch seat-map__legend-swatch--booked"
            aria-hidden="true"
          />
          <span>Đã đặt</span>
        </div>
      </div>
    </div>
  );
};