import { useCallback, useEffect, useState, type FormEvent } from "react";
import axiosClient, { type NormalizedApiError } from "../../api/axiosClient";
import type {
  BookingStatus,
  IBooking,
  IMovie,
  IPaginatedResponse,
  IShowtime,
  IUser,
} from "../../types";

type StatusFilter = "all" | BookingStatus;

interface AdminBookingsPayload {
  data?: IBooking[];
  bookings?: IBooking[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  pagination?: {
    page?: number;
    limit?: number;
    totalItems?: number;
    totalPages?: number;
  };
}

const formatVnd = (value: number): string =>
  `${new Intl.NumberFormat("vi-VN").format(Number(value) || 0)} đ`;

const formatDateTime = (iso?: string): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN");
};

const getCustomerLabel = (userId: string | IUser): string => {
  if (!userId || typeof userId === "string") return userId || "—";
  return userId.email ? `${userId.name} (${userId.email})` : userId.name || "—";
};

const getShowtimeLabel = (showtimeId: string | IShowtime): string => {
  if (!showtimeId || typeof showtimeId === "string") return showtimeId || "—";
  const movie = showtimeId.movieId;
  const movieTitle =
    movie && typeof movie === "object" ? (movie as IMovie).title : "";
  const start = showtimeId.startTime
    ? new Date(showtimeId.startTime).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
  return movieTitle ? `${movieTitle}${start ? ` · ${start}` : ""}` : showtimeId._id;
};

export const ManageBookingsPage = () => {
  const [codeInput, setCodeInput] = useState("");
  const [statusInput, setStatusInput] = useState<StatusFilter>("all");
  const [appliedFilters, setAppliedFilters] = useState<{
    code: string;
    status: StatusFilter;
  }>({
    code: "",
    status: "all",
  });

  const [page, setPage] = useState(1);
  const limit = 10;

  const [bookings, setBookings] = useState<IBooking[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedBooking, setSelectedBooking] = useState<IBooking | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchBookings = useCallback(
    async (
      targetPage: number,
      filters: { code: string; status: StatusFilter }
    ) => {
      setLoading(true);
      setError("");
      try {
        const params: Record<string, string | number> = {
          page: targetPage,
          limit,
        };
        if (filters.code.trim()) params.code = filters.code.trim();
        if (filters.status !== "all") params.status = filters.status;

        const res = await axiosClient.get<
          IPaginatedResponse<IBooking> & AdminBookingsPayload
        >("/bookings/admin", { params });

        const body = res.data;
        const list = Array.isArray(body?.data)
          ? body.data
          : Array.isArray(body?.bookings)
            ? body.bookings
            : [];

        setBookings(list);
        setTotal(
          Number(body?.pagination?.totalItems ?? body?.total ?? list.length)
        );
        setTotalPages(
          Math.max(
            1,
            Number(body?.pagination?.totalPages ?? body?.totalPages ?? 1)
          )
        );
      } catch (err: unknown) {
        const apiErr = err as NormalizedApiError;
        setError(apiErr?.message || "Không thể tải danh sách đơn đặt vé.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchBookings(page, appliedFilters);
  }, [page, appliedFilters, fetchBookings]);

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSelectedBooking(null);
    setPage(1);
    setAppliedFilters({
      code: codeInput,
      status: statusInput,
    });
  };

  const handleReset = () => {
    setCodeInput("");
    setStatusInput("all");
    setSelectedBooking(null);
    setPage(1);
    setAppliedFilters({ code: "", status: "all" });
  };

  return (
    <section className="space-y-6 bg-canvas text-ink">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Quản lý đơn đặt vé
          </h1>
          <p className="mt-1 text-sm text-muted">
            Tra cứu theo mã <code>bookingCode</code> và trạng thái qua{" "}
            <code>/api/bookings/admin</code>
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-3"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="booking-code" className="text-xs font-medium text-muted">
              Mã đơn
            </label>
            <input
              id="booking-code"
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="BK-2026..."
              className="rounded-lg border border-line bg-surface-alt px-3 py-1.5 text-sm text-ink outline-none focus:border-brand"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="booking-status"
              className="text-xs font-medium text-muted"
            >
              Trạng thái
            </label>
            <select
              id="booking-status"
              value={statusInput}
              onChange={(e) => setStatusInput(e.target.value as StatusFilter)}
              className="rounded-lg border border-line bg-surface-alt px-3 py-1.5 text-sm text-ink outline-none focus:border-brand"
            >
              <option value="all">Tất cả</option>
              <option value="confirmed">Đã xác nhận</option>
              <option value="cancelled">Đã hủy</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-hover disabled:opacity-60"
          >
            Tìm kiếm
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm font-medium text-ink transition hover:opacity-85"
          >
            Đặt lại
          </button>
        </form>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-brand"
        >
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-line bg-surface shadow-xs">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-alt text-xs uppercase text-muted">
              <th className="px-4 py-3">Mã đơn</th>
              <th className="px-4 py-3">Khách hàng</th>
              <th className="px-4 py-3">Suất chiếu</th>
              <th className="px-4 py-3">Ghế</th>
              <th className="px-4 py-3">Tổng tiền</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Ngày tạo</th>
              <th className="px-4 py-3 text-right">Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted">
                  Đang tải danh sách đơn...
                </td>
              </tr>
            ) : bookings.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted">
                  Không tìm thấy đơn đặt vé phù hợp.
                </td>
              </tr>
            ) : (
              bookings.map((booking) => {
                const seatCodes = Array.isArray(booking.seats)
                  ? booking.seats.map((s) => s.code).join(", ")
                  : "—";

                return (
                  <tr
                    key={booking._id}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-4 py-3 font-semibold text-ink">
                      {booking.bookingCode}
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {getCustomerLabel(booking.userId)}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {getShowtimeLabel(booking.showtimeId)}
                    </td>
                    <td className="px-4 py-3 text-ink">{seatCodes}</td>
                    <td className="px-4 py-3 font-medium text-ink">
                      {formatVnd(booking.totalPrice)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          booking.status === "confirmed"
                            ? "bg-surface-alt text-accent"
                            : "bg-surface-alt text-muted"
                        }`}
                      >
                        {booking.status === "confirmed"
                          ? "Đã xác nhận"
                          : "Đã hủy"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {formatDateTime(booking.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(booking)}
                        className="rounded-lg border border-line bg-surface-alt px-2.5 py-1 text-xs font-medium text-ink hover:opacity-85"
                      >
                        Xem
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <span>
          Tổng: <strong className="text-ink">{total}</strong> đơn · Trang{" "}
          <strong className="text-ink">{page}</strong> /{" "}
          <strong className="text-ink">{totalPages}</strong>
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={loading || page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-50"
          >
            Trước
          </button>
          <button
            type="button"
            disabled={loading || page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-50"
          >
            Sau
          </button>
        </div>
      </div>

      {selectedBooking && (
        <div className="rounded-xl border border-line bg-surface p-5 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Chi tiết đơn {selectedBooking.bookingCode}
              </h2>
              <p className="mt-1 text-xs text-muted">
                Mã giảm giá: {selectedBooking.couponCode || "Không áp dụng"} ·
                Giảm: {formatVnd(selectedBooking.discountAmount)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedBooking(null)}
              className="rounded-lg border border-line bg-surface-alt px-3 py-1 text-xs font-medium text-ink"
            >
              Đóng
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {selectedBooking.seats?.map((seat) => (
              <span
                key={seat.code}
                className="rounded-lg border border-line bg-surface-alt px-2.5 py-1 text-xs text-ink"
              >
                {seat.code} ({seat.type}) — {formatVnd(seat.price)}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};