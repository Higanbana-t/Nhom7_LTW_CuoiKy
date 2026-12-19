import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, Film, Sparkles, Star, Ticket } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { Badge } from '../../components/common/Badge';
import { MovieCard } from '../../components/common/MovieCard';
import { Spinner } from '../../components/common/Spinner';
import type { IApiResponse, IMovie } from '../../types';
import './HomePage.css';

type TabStatus = 'all' | 'now_showing' | 'coming_soon';

export const HomePage = () => {
  const [nowShowing, setNowShowing] = useState<IMovie[]>([]);
  const [comingSoon, setComingSoon] = useState<IMovie[]>([]);
  const [activeTab, setActiveTab] = useState<TabStatus>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHomeMovies = async () => {
      try {
        setLoading(true);
        setError(null);

        const [nowRes, soonRes] = await Promise.all([
          axiosClient.get<IApiResponse<IMovie[]>>('/movies', {
            params: { status: 'now_showing', limit: 8 },
          }),
          axiosClient.get<IApiResponse<IMovie[]>>('/movies', {
            params: { status: 'coming_soon', limit: 8 },
          }),
        ]);

        setNowShowing(nowRes.data.data);
        setComingSoon(soonRes.data.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không thể tải danh sách phim');
      } finally {
        setLoading(false);
      }
    };

    fetchHomeMovies();
  }, []);

  const featuredMovie = nowShowing[0] ?? comingSoon[0] ?? null;

  return (
    <div className="home-page">
      {/* 1. Hero Banner */}
      <section className="home-page__hero">
        {featuredMovie ? (
          <div className="home-page__hero-grid">
            <div className="home-page__hero-info">
              <div className="home-page__hero-meta">
                <Badge variant="danger">
                  <span className="home-page__hero-badge-inner">
                    <Sparkles className="home-page__hero-meta-icon" />
                    Phim nổi bật
                  </span>
                </Badge>
                <span className="home-page__hero-rating">
                  <Star className="home-page__hero-meta-icon home-page__hero-meta-icon--fill" />
                  {featuredMovie.rating.toFixed(1)} / 10
                </span>
                <span className="home-page__hero-duration">
                  <Clock className="home-page__hero-meta-icon" />
                  {featuredMovie.duration} phút
                </span>
              </div>

              <h1 className="home-page__hero-title">{featuredMovie.title}</h1>

              {featuredMovie.genres?.length > 0 && (
                <div className="home-page__hero-genres">
                  {featuredMovie.genres.map((genre) => (
                    <span key={genre} className="home-page__hero-genre">
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              <p className="home-page__hero-desc">{featuredMovie.description}</p>

              <div className="home-page__hero-actions">
                <Link
                  to={`/movies/${featuredMovie._id}`}
                  className="home-page__hero-cta-primary"
                >
                  <Ticket className="home-page__cta-icon" />
                  Đặt vé ngay
                </Link>
                <Link to="/movies" className="home-page__hero-cta-secondary">
                  Khám phá kho phim
                  <ArrowRight className="home-page__cta-icon" />
                </Link>
              </div>
            </div>

            <div className="home-page__hero-poster-wrap">
              <Link
                to={`/movies/${featuredMovie._id}`}
                className="home-page__hero-poster-link"
              >
                <img
                  src={featuredMovie.posterUrl}
                  alt={featuredMovie.title}
                  className="home-page__hero-poster"
                />
              </Link>
            </div>
          </div>
        ) : (
          <div className="home-page__hero-fallback">
            <h1 className="home-page__hero-fallback-title">
              Trải nghiệm điện ảnh đỉnh cao tại Mini Cinema
            </h1>
            <p className="home-page__hero-fallback-desc">
              Đặt vé trực tuyến nhanh chóng, chọn ghế trực quan theo thời gian thực và nhận ưu đãi mỗi ngày.
            </p>
            <div className="home-page__hero-fallback-action">
              <Link to="/movies" className="home-page__hero-fallback-cta">
                <Film className="home-page__cta-icon" />
                Xem danh sách phim
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* 2. Bộ chuyển Tab nhanh */}
      <div className="home-page__tabs-bar">
        <div className="home-page__tabs" role="tablist" aria-label="Phân loại phim">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
            className={`home-page__tab ${
              activeTab === 'all' ? 'home-page__tab--active' : ''
            }`.trim()}
          >
            Tất cả ({nowShowing.length + comingSoon.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'now_showing'}
            onClick={() => setActiveTab('now_showing')}
            className={`home-page__tab ${
              activeTab === 'now_showing' ? 'home-page__tab--active' : ''
            }`.trim()}
          >
            Đang chiếu ({nowShowing.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'coming_soon'}
            onClick={() => setActiveTab('coming_soon')}
            className={`home-page__tab ${
              activeTab === 'coming_soon' ? 'home-page__tab--active' : ''
            }`.trim()}
          >
            Sắp chiếu ({comingSoon.length})
          </button>
        </div>

        <Link to="/movies" className="home-page__advanced-link">
          Tìm kiếm &amp; lọc nâng cao
          <ArrowRight className="home-page__cta-icon" />
        </Link>
      </div>

      {loading && <Spinner label="Đang tải danh sách phim..." />}

      {error && (
        <div className="home-page__error">
          Không thể tải dữ liệu phim ({error}). Vui lòng kiểm tra kết nối máy chủ.
        </div>
      )}

      {/* 3. Khu vực Phim Đang Chiếu */}
      {!loading && !error && (activeTab === 'all' || activeTab === 'now_showing') && (
        <section className="home-page__section">
          <div className="home-page__section-header">
            <div className="home-page__section-heading">
              <span className="home-page__section-bar" />
              <h2 className="home-page__section-title">Phim Đang Chiếu</h2>
            </div>
            <Link to="/movies?status=now_showing" className="home-page__view-all">
              Xem tất cả →
            </Link>
          </div>

          {nowShowing.length > 0 ? (
            <div className="home-page__grid">
              {nowShowing.map((movie) => (
                <MovieCard key={movie._id} movie={movie} />
              ))}
            </div>
          ) : (
            <p className="home-page__empty">Hiện chưa có phim nào đang chiếu.</p>
          )}
        </section>
      )}

      {/* 4. Khu vực Phim Sắp Chiếu */}
      {!loading && !error && (activeTab === 'all' || activeTab === 'coming_soon') && (
        <section className="home-page__section">
          <div className="home-page__section-header">
            <div className="home-page__section-heading">
              <span className="home-page__section-bar home-page__section-bar--accent" />
              <h2 className="home-page__section-title">
                Phim Sắp Chiếu
                <Calendar className="home-page__section-icon" />
              </h2>
            </div>
            <Link to="/movies?status=coming_soon" className="home-page__view-all">
              Xem tất cả →
            </Link>
          </div>

          {comingSoon.length > 0 ? (
            <div className="home-page__grid">
              {comingSoon.map((movie) => (
                <MovieCard key={movie._id} movie={movie} />
              ))}
            </div>
          ) : (
            <p className="home-page__empty">Hiện chưa có lịch phim sắp chiếu.</p>
          )}
        </section>
      )}
    </div>
  );
};
