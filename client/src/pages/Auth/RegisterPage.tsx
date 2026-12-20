import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film, UserPlus } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { useAuth } from '../../context/AuthContext';
import './RegisterPage.css';

interface RegisterFieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const errors: RegisterFieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.name = 'Vui lòng nhập họ và tên';
    } else if (trimmedName.length < 2) {
      errors.name = 'Họ và tên phải có ít nhất 2 ký tự';
    }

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

    if (!confirmPassword) {
      errors.confirmPassword = 'Vui lòng xác nhận lại mật khẩu';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Mật khẩu xác nhận không khớp';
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
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate('/');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Đăng ký tài khoản thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-page__brand">
        <Film className="register-page__brand-icon" />
        <span className="register-page__brand-text">Mini Cinema</span>
      </div>

      <h1 className="register-page__title">Tạo tài khoản mới</h1>
      <p className="register-page__subtitle">
        Đăng ký thành viên để đặt ghế trực tuyến và nhận ưu đãi vé xem phim.
      </p>

      <form onSubmit={handleSubmit} noValidate className="register-page__form">
        <Input
          label="Họ và tên"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErrors.name) {
              setFieldErrors((prev) => ({ ...prev, name: undefined }));
            }
          }}
          error={fieldErrors.name}
          placeholder="Nguyễn Văn A"
        />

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
          placeholder="nguyenvana@gmail.com"
        />

        <Input
          label="Mật khẩu"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          error={fieldErrors.password}
          placeholder="Tối thiểu 6 ký tự"
        />

        <Input
          label="Xác nhận mật khẩu"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (fieldErrors.confirmPassword) {
              setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }
          }}
          error={fieldErrors.confirmPassword}
          placeholder="Nhập lại mật khẩu"
        />

        {serverError && (
          <p role="alert" className="register-page__error">
            {serverError}
          </p>
        )}

        <Button type="submit" isLoading={submitting} className="register-page__submit-btn">
          <UserPlus className="register-page__submit-icon" />
          Đăng ký tài khoản
        </Button>
      </form>

      <p className="register-page__footer">
        Đã có tài khoản?{' '}
        <Link to="/login" className="register-page__login-link">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
};
