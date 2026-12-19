import { useEffect, useMemo } from 'react';
import { Film, X } from 'lucide-react';
import './TrailerModal.css';

interface TrailerModalProps {
  isOpen: boolean;
  onClose: () => void;
  movieTitle: string;
  trailerUrl: string;
}

const extractYouTubeVideoId = (rawUrl: string): string | null => {
  if (!rawUrl) {
    return null;
  }

  const trimmed = rawUrl.trim();
  const pattern =
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = trimmed.match(pattern);
  return match ? match[1] : null;
};

export const TrailerModal = ({
  isOpen,
  onClose,
  movieTitle,
  trailerUrl,
}: TrailerModalProps) => {
  const embedUrl = useMemo(() => {
    const videoId = extractYouTubeVideoId(trailerUrl);
    if (!videoId) {
      return null;
    }
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
  }, [trailerUrl]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trailer-modal-title"
      className="trailer-modal-overlay"
      onClick={onClose}
    >
      <div className="trailer-modal" onClick={(event) => event.stopPropagation()}>
        <div className="trailer-modal__header">
          <h2 id="trailer-modal-title" className="trailer-modal__title">
            Trailer — {movieTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trailer"
            className="trailer-modal__close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="trailer-modal__body">
          {embedUrl ? (
            <iframe
              className="trailer-modal__iframe"
              src={embedUrl}
              title={`Trailer phim ${movieTitle}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="trailer-modal__fallback">
              <Film size={36} />
              <p className="trailer-modal__fallback-text">
                Liên kết trailer của phim hiện không khả dụng hoặc chưa được cập nhật.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};