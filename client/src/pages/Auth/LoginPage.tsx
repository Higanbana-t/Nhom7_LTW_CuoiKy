import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film, LogIn } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { useAuth } from '../../context/AuthContext';
import './LoginPage.css';

interface LoginFieldErrors {
  email?: string;
  password?: string;
}

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const errors: LoginFieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Vui lòng nhập email';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Định dạng email không hợp lệ';
    }

    if (!password) {
      errors.password = 'Vui lòng nhập mật khẩu';
    } else if (password.length < 6) {
      errors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      if (loggedInUser.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const fillQuickAccount = (presetEmail: string, presetPassword: string) => {
    setEmail(presetEmail);
    setPassword(presetPassword);
    setFieldErrors({});
    setServerError(null);
  };

  return (
    <div className="login-page">
      <div className="login-page__brand">
        <Film className="login-page__brand-icon" />
        <span className="login-page__brand-text">Mini Cinema</span>
      </div>

      <h1 className="login-page__title">Đăng nhập</h1>
      <p className="login-page__subtitle">
        Đăng nhập để đặt vé nhanh chóng và theo dõi lịch sử vé của bạn.
      </p>

      <div className="login-page__quick-box">
        <p className="login-page__quick-label">
          Điền nhanh tài khoản mẫu (dành cho nhóm dev test API):
        </p>
        <div className="login-page__quick-actions">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fillQuickAccount('user@cinema.vn', '123456')}
          >
            User mẫu
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fillQuickAccount('admin@cinema.vn', '123456')}
          >
            Admin mẫu
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="login-page__form">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }
          }}
          error={fieldErrors.email}
          placeholder="user@cinema.vn"
        />

        <Input
          label="Mật khẩu"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          error={fieldErrors.password}
          placeholder="••••••"
        />

        {serverError && (
          <p role="alert" className="login-page__error">
            {serverError}
          </p>
        )}

        <Button type="submit" isLoading={submitting} className="login-page__submit-btn">
          <LogIn className="login-page__submit-icon" />
          Đăng nhập
        </Button>
      </form>

      <p className="login-page__footer">
        Chưa có tài khoản?{' '}
        <Link to="/register" className="login-page__register-link">
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
};
