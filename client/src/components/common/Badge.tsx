import type { ReactNode } from 'react';
import './Badge.css';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info';

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

export const Badge = ({
  variant = 'default',
  className = '',
  children,
}: BadgeProps) => {
  const classes = ['badge', `badge--${variant}`, className].filter(Boolean).join(' ');

  return <span className={classes}>{children}</span>;
};
