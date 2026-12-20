import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Film,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Button } from '../common/Button';
import './MainLayout.css';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `main-layout__nav-link ${isActive ? 'main-layout__nav-link--active' : ''}`.trim();

const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  `main-layout__mobile-link ${isActive ? 'main-layout__mobile-link--active' : ''}`.trim();

export const MainLayout = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = () => {
    closeMobileMenu();
    logout();
  };

  return (
    <div className="main-layout">
      <header className="main-layout__header">
        <div className="main-layout__header-inner">
          <Link to="/" onClick={closeMobileMenu} className="main-layout__brand">
            <Film className="main-layout__brand-icon" />
            <span>Mini Cinema</span>
          </Link>

          {/* Menu Desktop */}
          <nav aria-label="Điều hướng chính" className="main-layout__nav">
            <NavLink to="/" end className={navLinkClass}>
              Trang chủ
            </NavLink>
            <NavLink to="/movies" className={navLinkClass}>
              Phim
            </NavLink>
            {user && (
              <>
                <NavLink to="/my-tickets" className={navLinkClass}>
                  <span className="main-layout__nav-link-content">
                    <Ticket className="main-layout__nav-icon" />
                    Vé của tôi
                  </span>
                </NavLink>
                <NavLink to="/profile" className={navLinkClass}>
                  <span className="main-layout__nav-link-content">
                    <User className="main-layout__nav-icon" />
                    Hồ sơ
                  </span>
                </NavLink>
              </>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                <span className="main-layout__nav-link-content">
                  <ShieldCheck className="main-layout__nav-icon" />
                  Quản trị
                </span>
              </NavLink>
            )}
          </nav>

          {/* Nút chức năng bên phải */}
          <div className="main-layout__actions">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
              className="main-layout__theme-btn"
            >
              {theme === 'dark' ? (
                <Sun className="main-layout__theme-icon main-layout__theme-icon--sun" />
              ) : (
                <Moon className="main-layout__theme-icon" />
              )}
            </button>

            {user ? (
              <div className="main-layout__user-actions">
                <Link to="/profile" className="main-layout__user-pill">
                  <User className="main-layout__nav-icon" />
                  {user.name}
                </Link>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut className="main-layout__nav-icon" />
                  <span>Đăng xuất</span>
                </Button>
              </div>
            ) : (
              <div className="main-layout__auth-actions">
                <Link to="/login" className="main-layout__login-link">
                  Đăng nhập
                </Link>
                <Link to="/register" className="main-layout__register-link">
                  Đăng ký
                </Link>
              </div>
            )}

            {/* Nút mở menu trên Mobile */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={mobileMenuOpen}
              className="main-layout__menu-btn"
            >
              {mobileMenuOpen ? (
                <X className="main-layout__menu-icon" />
              ) : (
                <Menu className="main-layout__menu-icon" />
              )}
            </button>
          </div>
        </div>

        {/* Ngăn kéo Menu Mobile */}
        {mobileMenuOpen && (
          <div className="main-layout__mobile-drawer">
            <nav aria-label="Điều hướng di động" className="main-layout__mobile-nav">
              <NavLink to="/" end onClick={closeMobileMenu} className={mobileNavLinkClass}>
                Trang chủ
              </NavLink>
              <NavLink to="/movies" onClick={closeMobileMenu} className={mobileNavLinkClass}>
                Phim
              </NavLink>
              {user && (
                <>
                  <NavLink to="/my-tickets" onClick={closeMobileMenu} className={mobileNavLinkClass}>
                    <Ticket className="main-layout__nav-icon" />
                    Vé của tôi
                  </NavLink>
                  <NavLink to="/profile" onClick={closeMobileMenu} className={mobileNavLinkClass}>
                    <User className="main-layout__nav-icon" />
                    Hồ sơ ({user.name})
                  </NavLink>
                </>
              )}
              {user?.role === 'admin' && (
                <NavLink to="/admin" onClick={closeMobileMenu} className={mobileNavLinkClass}>
                  <ShieldCheck className="main-layout__nav-icon" />
                  Quản trị
                </NavLink>
              )}
            </nav>

            <div className="main-layout__mobile-footer">
              {user ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="main-layout__logout-full"
                >
                  <LogOut className="main-layout__nav-icon" />
                  Đăng xuất
                </Button>
              ) : (
                <div className="main-layout__mobile-auth-grid">
                  <Link
                    to="/login"
                    onClick={closeMobileMenu}
                    className="main-layout__mobile-login"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    onClick={closeMobileMenu}
                    className="main-layout__mobile-register"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="main-layout__main">
        <Outlet />
      </main>

      <footer className="main-layout__footer">
        © 2026 Mini Cinema — Hệ thống đặt vé xem phim trực tuyến.
      </footer>
    </div>
  );
};
