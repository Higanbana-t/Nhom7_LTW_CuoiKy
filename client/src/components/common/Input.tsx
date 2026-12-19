import { useId, type InputHTMLAttributes } from 'react';
import './Input.css';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = ({
  label,
  error,
  id,
  className = '',
  ...rest
}: InputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const controlClasses = [
    'input-field__control',
    error ? 'input-field__control--error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="input-field">
      {label && (
        <label htmlFor={inputId} className="input-field__label">
          {label}
        </label>
      )}
      <input id={inputId} className={controlClasses} {...rest} />
      {error && <p className="input-field__error">{error}</p>}
    </div>
  );
};
