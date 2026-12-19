import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Play,
  Star,
  Ticket,
  User,
  Users,
} from 'lucide-react';
import axiosClient, { type NormalizedApiError } from '../../api/axiosClient';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Spinner } from '../../components/common/Spinner';
import type { IApiResponse, IMovie, IShowtime } from '../../types';
import { ShowtimePicker, type ShowtimeNoticePayload } from './ShowtimePicker';
import { TrailerModal } from './TrailerModal';
import './MovieDetailPage.css';

interface MovieDetailPayload {
  movie: IMovie;
  showtimes: IShowtime[];
}

interface NoticeModalState extends ShowtimeNoticePayload {
  isOpen: boolean;
}

const FALLBACK_POSTER =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='600' viewBox='0 0 400 600'><rect width='400' height='600' fill='%231e293b'/><text x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='20'>Mini Cinema</text></svg>";

const formatReleaseDate = (isoDate: string): string => {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Đang cập nhật';
  }
  return parsed.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const MovieDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [movie, setMovie] = useState<IMovie | null>(null);
  const [showtimes, setShowtimes] = useState<IShowtime[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isTrailerOpen, setIsTrailerOpen] = useState<boolean>(false);
  const [noticeModal, setNoticeModal] = useState<NoticeModalState>({
    isOpen: false,
    title: '',
    message: '',
  });

  useEffect(() => {
    if (!id) {
      setErrorMessage('Không tìm thấy mã phim hợp lệ.');
      setLoading(false);
      return undefined;
    }

    let isActive = true;

    const fetchMovieDetail = async () => {
      setLoading(true);
      setErrorMessage('');

      try {
        const response = await axiosClient.get<IApiResponse<MovieDetailPayload>>(
          `/movies/${id}`
        );

        if (!isActive) {
          return;
        }

        setMovie(response.data.data.movie);
        setShowtimes(response.data.data.showtimes ?? []);
      } catch (error) {
        if (!isActive) {
          return;
        }
        const apiError = error as NormalizedApiError;
        setErrorMessage(apiError.message || 'Không thể tải thông tin phim.');
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void fetchMovieDetail();

    return () => {
      isActive = false;
    };
  }, [id]);

  const handleOpenNotice = useCallback((notice: ShowtimeNoticePayload) => {
    setNoticeModal({
      isOpen: true,
      title: notice.title,
      message: notice.message,
    });
  }, []);

  const handleCloseNotice = useCallback(() => {
    setNoticeModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  if (loading) {
    return <Spinner label="Đang tải thông tin phim..." size="lg" />;
  }

  if (errorMessage || !movie) {
    return (
      <section className="movie-detail-error">
        <p className="movie-detail-error__message">
          {errorMessage || 'Không tìm thấy thông tin phim.'}
        </p>
        <Button variant="outline" onClick={() => navigate('/movies')}>
          <ArrowLeft size={16} />
          Quay lại danh sách phim
        </Button>
      </section>
    );
  }

  const isNowShowing = movie.status === 'now_showing';
  const directorText = movie.director?.trim() || 'Đang cập nhật';
  const castText =
    Array.isArray(movie.cast) && movie.cast.length > 0
      ? movie.cast.join(', ')
      : 'Đang cập nhật';

  return (
    <div className="movie-detail-page">
      <div className="movie-detail-page__topbar">
        <Button variant="ghost" size="sm" onClick={() => navigate('/movies')}>
          <ArrowLeft size={16} />
          Danh sách phim
        </Button>
      </div>

      <article className="movie-detail-card">
        <div className="movie-detail-card__poster-wrap">
          <img
            src={movie.posterUrl || FALLBACK_POSTER}
            alt={`Poster phim ${movie.title}`}
            className="movie-detail-card__poster"
            onError={(event) => {
              event.currentTarget.src = FALLBACK_POSTER;
            }}
          />
        </div>

        <div className="movie-detail-card__info">
          <div className="movie-detail-card__badges">
            <Badge variant={isNowShowing ? 'success' : 'warning'}>
              {isNowShowing ? 'Đang chiếu' : 'Sắp chiếu'}
            </Badge>
            {movie.genres.map((genre) => (
              <Badge key={genre} variant="default">
                {genre}
              </Badge>
            ))}
          </div>

          <h1 className="movie-detail-card__title">{movie.title}</h1>

          <div className="movie-detail-card__meta">
            <span className="movie-detail-card__meta-item">
              <Star size={18} className="movie-detail-card__rating-icon" />
              <strong>{movie.rating.toFixed(1)}</strong>/10
            </span>
            <span className="movie-detail-card__meta-item">
              <Clock size={18} />
              {movie.duration} phút
            </span>
            <span className="movie-detail-card__meta-item">
              <Calendar size={18} />
              Khởi chiếu: {formatReleaseDate(movie.releaseDate)}
            </span>
          </div>

          <div className="movie-detail-card__credits">
            <div className="movie-detail-card__credit-row">
              <User size={16} className="movie-detail-card__credit-icon" />
              <span className="movie-detail-card__credit-label">Đạo diễn:</span>
              <span>{directorText}</span>
            </div>
            <div className="movie-detail-card__credit-row">
              <Users size={16} className="movie-detail-card__credit-icon" />
              <span className="movie-detail-card__credit-label">Diễn viên:</span>
              <span>{castText}</span>
            </div>
          </div>

          <div>
            <h2 className="movie-detail-card__section-label">Nội dung phim</h2>
            <p className="movie-detail-card__description">
              {movie.description || 'Nội dung phim đang được cập nhật.'}
            </p>
          </div>

          <div className="movie-detail-card__actions">
            <Button
              variant="primary"
              size="lg"
              disabled={!movie.trailerUrl}
              onClick={() => setIsTrailerOpen(true)}
            >
              <Play size={18} />
              Xem Trailer
            </Button>
          </div>
        </div>
      </article>

      <section className="movie-detail-schedule" aria-labelledby="schedule-heading">
        <div className="movie-detail-schedule__header">
          <h2 id="schedule-heading" className="movie-detail-schedule__title">
            <Ticket size={20} />
            Lịch chiếu phim
          </h2>
          {showtimes.length > 0 && (
            <Badge variant="info">{showtimes.length} suất chiếu sắp tới</Badge>
          )}
        </div>

        <ShowtimePicker showtimes={showtimes} onNotify={handleOpenNotice} />
      </section>

      <TrailerModal
        isOpen={isTrailerOpen}
        onClose={() => setIsTrailerOpen(false)}
        movieTitle={movie.title}
        trailerUrl={movie.trailerUrl}
      />

      <Modal
        isOpen={noticeModal.isOpen}
        onClose={handleCloseNotice}
        title={noticeModal.title}
      >
        <div className="movie-detail-notice">
          <p className="movie-detail-notice__text">{noticeModal.message}</p>
          <div className="movie-detail-notice__actions">
            <Button variant="primary" onClick={handleCloseNotice}>
              Đã hiểu
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};