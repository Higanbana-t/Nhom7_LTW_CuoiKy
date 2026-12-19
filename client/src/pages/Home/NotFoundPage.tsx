import { Link } from 'react-router-dom';
import { Film, Home } from 'lucide-react';
import './NotFoundPage.css';

export const NotFoundPage = () => (
  <div className="not-found-page">
    <div className="not-found-page__card">
      <Film className="not-found-page__icon" />
      <h1 className="not-found-page__code">404</h1>
      <p className="not-found-page__title">Không tìm thấy trang bạn yêu cầu</p>
      <p className="not-found-page__desc">
        Đường dẫn có thể đã bị thay đổi, nhập sai địa chỉ hoặc không còn tồn tại trên hệ thống.
      </p>
      <Link to="/" className="not-found-page__home-link">
        <Home className="not-found-page__home-icon" />
        Quay về trang chủ
      </Link>
    </div>
  </div>
);
