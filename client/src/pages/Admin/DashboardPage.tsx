import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import axiosClient, { type NormalizedApiError } from "../../api/axiosClient";

interface RevenueKpi {
  totalRevenue: number;
  ticketsSold: number;
  confirmedBookings: number;
  cancelledBookings: number;
}

interface RevenueByMovieItem {
  _id: string;
  movieTitle: string;
  revenue: number;
  ticketsSold: number;
  bookingCount: number;
}

interface RevenueByDateItem {
  _id: string;
  revenue: number;
  ticketsSold: number;
  bookingCount: number;
}

interface RevenueStatsPayload {
  kpi?: RevenueKpi;
  byMovie?: RevenueByMovieItem[];
  byDate?: RevenueByDateItem[];
}

interface RevenueStatsResponse extends RevenueStatsPayload {
  data?: RevenueStatsPayload;
}

const formatVnd = (value: number): string =>
  `${new Intl.NumberFormat("vi-VN").format(Number(value) || 0)} đ`;

const formatCompactVnd = (value: number): string => {
  const num = Number(value) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}K`;
  return String(num);
};

export const DashboardPage = () => {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [appliedRange, setAppliedRange] = useState<{ from: string; to: string }>({
    from: "",
    to: "",
  });

  const [kpi, setKpi] = useState<RevenueKpi>({
    totalRevenue: 0,
    ticketsSold: 0,
    confirmedBookings: 0,
    cancelledBookings: 0,
  });
  const [byMovie, setByMovie] = useState<RevenueByMovieItem[]>([]);
  const [byDate, setByDate] = useState<RevenueByDateItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchStats = useCallback(async (from: string, to: string) => {
    setLoading(true);
    setError("");
    try {
      const params: Record<string, string> = {};
      if (from) params.from = from;
      if (to) params.to = to;

      const res = await axiosClient.get<RevenueStatsResponse>("/stats/revenue", {
        params,
      });
      const payload = res.data?.data ?? res.data;

      setKpi({
        totalRevenue: payload?.kpi?.totalRevenue ?? 0,
        ticketsSold: payload?.kpi?.ticketsSold ?? 0,
        confirmedBookings: payload?.kpi?.confirmedBookings ?? 0,
        cancelledBookings: payload?.kpi?.cancelledBookings ?? 0,
      });
      setByMovie(Array.isArray(payload?.byMovie) ? payload.byMovie : []);
      setByDate(Array.isArray(payload?.byDate) ? payload.byDate : []);
    } catch (err: unknown) {
      const apiErr = err as NormalizedApiError;
      setError(apiErr?.message || "Không thể tải dữ liệu thống kê doanh thu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStats(appliedRange.from, appliedRange.to);
  }, [appliedRange.from, appliedRange.to, fetchStats]);

  const handleFilterSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (fromDate && toDate && fromDate > toDate) {
      setError("Từ ngày không được lớn hơn đến ngày.");
      return;
    }
    setAppliedRange({ from: fromDate, to: toDate });
  };

  const handleResetFilter = () => {
    setFromDate("");
    setToDate("");
    setError("");
    setAppliedRange({ from: "", to: "" });
  };

  const kpiCards = useMemo(
    () => [
      {
        label: "Tổng doanh thu",
        value: formatVnd(kpi.totalRevenue),
        accent: "text-brand",
      },
      {
        label: "Vé đã bán",
        value: String(kpi.ticketsSold),
        accent: "text-accent",
      },
      {
        label: "Đơn đã xác nhận",
        value: String(kpi.confirmedBookings),
        accent: "text-ink",
      },
      {
        label: "Đơn đã hủy",
        value: String(kpi.cancelledBookings),
        accent: "text-muted",
      },
    ],
    [kpi]
  );

  return (
    <section className="space-y-6 bg-canvas text-ink">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Tổng quan &amp; Thống kê doanh thu
          </h1>
          <p className="mt-1 text-sm text-muted">
            Tổng hợp từ MongoDB Aggregation Pipeline (đơn xác nhận)
          </p>
        </div>

        <form
          onSubmit={handleFilterSubmit}
          className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-3"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="stats-from" className="text-xs font-medium text-muted">
              Từ ngày
            </label>
            <input
              id="stats-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded-lg border border-line bg-surface-alt px-3 py-1.5 text-sm text-ink outline-none focus:border-brand"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="stats-to" className="text-xs font-medium text-muted">
              Đến ngày
            </label>
            <input
              id="stats-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded-lg border border-line bg-surface-alt px-3 py-1.5 text-sm text-ink outline-none focus:border-brand"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-hover disabled:opacity-60"
          >
            Lọc
          </button>

          <button
            type="button"
            onClick={handleResetFilter}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-line bg-surface p-5 shadow-xs"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              {item.label}
            </p>
            <p className={`mt-2 text-2xl font-bold ${item.accent}`}>
              {loading ? "..." : item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-line bg-surface p-5 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-ink">
            Doanh thu theo phim
          </h2>
          {byMovie.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">
              {loading ? "Đang tải biểu đồ..." : "Chưa có dữ liệu doanh thu."}
            </p>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byMovie}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-line)" />
                  <XAxis
                    dataKey="movieTitle"
                    tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                  />
                  <YAxis
                    tickFormatter={formatCompactVnd}
                    tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value) => [
                      formatVnd(Number(value ?? 0)),
                      "Doanh thu",
                    ]}
                    contentStyle={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-line)",
                      color: "var(--text-ink)",
                      borderRadius: "10px",
                    }}
                  />
                  <Bar
                    dataKey="revenue"
                    fill="var(--brand-primary)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-line bg-surface p-5 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-ink">
            Doanh thu theo ngày
          </h2>
          {byDate.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">
              {loading ? "Đang tải biểu đồ..." : "Chưa có dữ liệu theo ngày."}
            </p>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={byDate}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-line)" />
                  <XAxis
                    dataKey="_id"
                    tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                  />
                  <YAxis
                    tickFormatter={formatCompactVnd}
                    tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value) => [
                      formatVnd(Number(value ?? 0)),
                      "Doanh thu",
                    ]}
                    contentStyle={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-line)",
                      color: "var(--text-ink)",
                      borderRadius: "10px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="var(--brand-accent)"
                    fill="var(--accent-tint)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};