import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import './CountdownTimer.css';

interface CountdownTimerProps {
  durationSeconds?: number;
  isPaused?: boolean;
  onExpire: () => void;
}

const DEFAULT_HOLD_SECONDS = 300;
const URGENT_THRESHOLD_SECONDS = 60;

const formatRemainingTime = (totalSeconds: number): string => {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

export const CountdownTimer = ({
  durationSeconds = DEFAULT_HOLD_SECONDS,
  isPaused = false,
  onExpire,
}: CountdownTimerProps) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(durationSeconds);
  const onExpireRef = useRef(onExpire);
  const hasExpiredRef = useRef<boolean>(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    setSecondsLeft(durationSeconds);
    hasExpiredRef.current = false;
  }, [durationSeconds]);

  useEffect(() => {
    if (isPaused || hasExpiredRef.current) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          if (!hasExpiredRef.current) {
            hasExpiredRef.current = true;
            onExpireRef.current();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isPaused]);

  const isUrgent = secondsLeft <= URGENT_THRESHOLD_SECONDS;
  const timerClasses = [
    'countdown-timer',
    isUrgent ? 'countdown-timer--urgent' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={timerClasses}
      role="timer"
      aria-live="polite"
      aria-label={`Thời gian giữ ghế còn lại ${formatRemainingTime(secondsLeft)}`}
    >
      <Timer size={18} aria-hidden="true" />
      <span className="countdown-timer__label">Thời gian giữ ghế:</span>
      <span className="countdown-timer__value">
        {formatRemainingTime(secondsLeft)}
      </span>
    </div>
  );
};