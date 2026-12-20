import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  ClipboardList,
  DoorOpen,
  Film,
  LayoutDashboard,
  LogOut,
  Moon,
  Sun,
  Tag,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Button } from '../common/Button';
import './AdminLayout.css';

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  `admin-layout__nav-link ${isActive ? 'admin-layout__nav-link--active' : ''}`.trim();

export const AdminLayout = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false); // State to manage the sidebar drawer visibility

  return (
    <div className="admin-layout">
      {drawerOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={() => setDrawerOpen(false)}
          className="admin-layout__backdrop"
        />
      )}
      <aside
        className={`admin-layout__sidebar ${
          drawerOpen ? 'admin-layout__sidebar--open' : ''
        }`.trim()}
      >
        <div className="admin-layout__sidebar-header">
          <Link to="/admin" className="admin-layout__brand">
            Mini Cinema Admin
          </Link>
          <button
            type="button"
            aria-label="Đóng menu"
            onClick={() => setDrawerOpen(false)}
            className="admin-layout__mobile-close"
          >
            <X className="admin-layout__nav-icon" />
          </button>
        </div>

        <nav aria-label="Menu quản trị" className="admin-layout__nav">
          <NavLink to="/admin" end onClick={() => setDrawerOpen(false)} className={sidebarLinkClass}>
            <LayoutDashboard className="admin-layout__nav-icon" />
            Tổng quan
          </NavLink>
          <NavLink to="/admin/movies" onClick={() => setDrawerOpen(false)} className={sidebarLinkClass}>
            <Film className="admin-layout__nav-icon" />
            Phim
          </NavLink>
          <NavLink to="/admin/rooms" onClick={() => setDrawerOpen(false)} className={sidebarLinkClass}>
            <DoorOpen className="admin-layout__nav-icon" />
            Phòng chiếu
          </NavLink>
          <NavLink to="/admin/showtimes" onClick={() => setDrawerOpen(false)} className={sidebarLinkClass}>
            <CalendarClock className="admin-layout__nav-icon" />
            Suất chiếu
          </NavLink>
          <NavLink to="/admin/coupons" onClick={() => setDrawerOpen(false)} className={sidebarLinkClass}>
            <Tag className="admin-layout__nav-icon" />
            Mã giảm giá
          </NavLink>
          <NavLink to="/admin/bookings" onClick={() => setDrawerOpen(false)} className={sidebarLinkClass}>
            <ClipboardList className="admin-layout__nav-icon" />
            Đơn đặt vé
          </NavLink>
        </nav>

        <div className="admin-layout__sidebar-footer">
          <Link to="/" className="admin-layout__back-link">
            <ArrowLeft className="admin-layout__nav-icon" />
            Về trang người dùng
          </Link>
        </div>
      </aside>

      <div className="admin-layout__content">
        <header className="admin-layout__header">
          <div className="admin-layout__header-left">
            <button
              type="button"
              aria-label="Mở menu"
              onClick={() => setDrawerOpen(true)}
              className="admin-layout__mobile-menu"
            >
              <Menu className="admin-layout__nav-icon" />
            </button>
            <p className="admin-layout__greeting">
              Xin chào quản trị viên,{' '}
              <strong className="admin-layout__user-name">{user?.name}</strong>
            </p>
          </div>
          <div className="admin-layout__header-actions">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Chuyển đổi giao diện Sáng/Tối"
              className="admin-layout__theme-btn"
            >
              {theme === 'dark' ? (
                <Sun className="admin-layout__theme-icon admin-layout__theme-icon--sun" />
              ) : (
                <Moon className="admin-layout__theme-icon" />
              )}
            </button>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="admin-layout__nav-icon" />
              Đăng xuất
            </Button>
          </div>
        </header>

        <main className="admin-layout__main">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
