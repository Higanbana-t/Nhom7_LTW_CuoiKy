import { Link } from 'react-router-dom';
import { Clock, Star, Ticket } from 'lucide-react';
import type { IMovie } from '../../types';
import { Badge } from './Badge';
import './MovieCard.css';

interface MovieCardProps {
  movie: IMovie;
}

export const MovieCard = ({ movie }: MovieCardProps) => {
  const isNowShowing = movie.status === 'now_showing';

  return (
    <article className="movie-card">
      <Link to={`/movies/${movie._id}`} className="movie-card__poster-link">
        <img
          src={movie.posterUrl}
          alt={movie.title}
          loading="lazy"
          className="movie-card__poster"
        />
        <div className="movie-card__status-badge">
          <Badge variant={isNowShowing ? 'success' : 'warning'}>
            {isNowShowing ? 'Đang chiếu' : 'Sắp chiếu'}
          </Badge>
        </div>
        <div className="movie-card__rating-badge">
          <Star className="movie-card__rating-icon" />
          {movie.rating.toFixed(1)}
        </div>
      </Link>

      <div className="movie-card__body">
        <div className="movie-card__info">
          <Link to={`/movies/${movie._id}`} className="movie-card__title-link">
            <h3 className="movie-card__title">{movie.title}</h3>
          </Link>

          {movie.genres && movie.genres.length > 0 && (
            <div className="movie-card__genres">
              {movie.genres.slice(0, 3).map((genre) => (
                <span key={genre} className="movie-card__genre-tag">
                  {genre}
                </span>
              ))}
            </div>
          )}

          <p className="movie-card__duration">
            <Clock className="movie-card__duration-icon" />
            {movie.duration} phút
          </p>
        </div>

        <Link
          to={`/movies/${movie._id}`}
          className={`movie-card__cta ${
            isNowShowing ? 'movie-card__cta--primary' : 'movie-card__cta--secondary'
          }`}
        >
          {isNowShowing && <Ticket className="movie-card__cta-icon" />}
          {isNowShowing ? 'Đặt vé ngay' : 'Xem chi tiết'}
        </Link>
      </div>
    </article>
  );
};
