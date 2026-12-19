import './DashboardPage.css';

export const DashboardPage = () => {
  // TODO (TV5): 4 thẻ KPI, lọc khoảng ngày, 2 biểu đồ Recharts doanh thu theo phim & theo ngày (GET /api/stats/revenue)

  return (
    <div className="dashboard-page">
      <h1 className="dashboard-page__title">
        Tổng quan &amp; Thống kê doanh thu (Placeholder — TV5)
      </h1>
      <p className="dashboard-page__text">
        TODO (TV5): 4 thẻ KPI, lọc khoảng ngày, 2 biểu đồ Recharts doanh thu theo phim &amp; theo ngày qua{' '}
        <code>GET /api/stats/revenue</code>.
      </p>
    </div>
  );
};
