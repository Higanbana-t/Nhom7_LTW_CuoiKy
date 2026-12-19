import './Spinner.css';

interface SpinnerProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Spinner = ({ label = 'Đang tải...', size = 'md' }: SpinnerProps) => (
  <div className="spinner">
    <div
      role="status"
      aria-label={label}
      className={`spinner__circle spinner__circle--${size}`}
    />
    {label && <span className="spinner__label">{label}</span>}
  </div>
);
