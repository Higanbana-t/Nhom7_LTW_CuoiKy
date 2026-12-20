import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Film, RotateCcw, Search } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { Button } from '../../components/common/Button';
import { MovieCard } from '../../components/common/MovieCard';
import { Pagination } from '../../components/common/Pagination';
import { Spinner } from '../../components/common/Spinner';
import { useDebounce } from '../../hooks/useDebounce';
import type { IMovie } from '../../types';
import './MoviesPage.css';

interface IPaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

interface IMoviesApiResponse {
  success: boolean;
  data: IMovie[];
  pagination?: IPaginationMeta;
}

const GENRE_OPTIONS = [
  'Hành động',
  'Phiêu lưu',
  'Khoa học viễn tưởng',
  'Hoạt hình',
  'Hài hước',
  'Gia đình',
  'Chính kịch',
  'Siêu anh hùng',
  'Kỳ ảo',
  'Âm nhạc',
  'Tiểu sử',
  'Lịch sử',
  'Quái vật',
];

export const MoviesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Khởi tạo state từ URL (hỗ trợ điều hướng từ Trang chủ sang)
  const [searchInput, setSearchInput] = useState<string>(searchParams.get('q') || '');
  const [selectedGenres, setSelectedGenres] = useState<string[]>(() => {
    const initialGenre = searchParams.get('genre');
    return initialGenre ? initialGenre.split(',').filter(Boolean) : [];
  });
  const [status, setStatus] = useState<string>(searchParams.get('status') || '');
  const [date, setDate] = useState<string>(searchParams.get('date') || '');
  const [page, setPage] = useState<number>(() => {
    const initialPage = Number(searchParams.get('page'));
    return initialPage >= 1 ? initialPage : 1;
  });

  const debouncedSearch = useDebounce(searchInput, 400);

  const [movies, setMovies] = useState<IMovie[]>([]);
  const [pagination, setPagination] = useState<IPaginationMeta>({
    page: 1,
    limit: 8,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Đồng bộ tham số lên URL và gọi API GET /api/movies
  useEffect(() => {
    const nextParams: Record<string, string> = {};
    if (debouncedSearch.trim()) nextParams.q = debouncedSearch.trim();
    if (selectedGenres.length > 0) nextParams.genre = selectedGenres.join(',');
    if (status) nextParams.status = status;
    if (date) nextParams.date = date;
    if (page > 1) nextParams.page = String(page);

    setSearchParams(nextParams, { replace: true });

    const fetchMovies = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await axiosClient.get<IMoviesApiResponse>('/movies', {
          params: {
            q: debouncedSearch.trim() || undefined,
            genre: selectedGenres.length > 0 ? selectedGenres.join(',') : undefined,
            status: status || undefined,
            date: date || undefined,
            page,
            limit: 8,
          },
        });

        setMovies(res.data.data);
        if (res.data.pagination) {
          setPagination(res.data.pagination);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không thể tải danh sách phim');
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, [debouncedSearch, selectedGenres, status, date, page, setSearchParams]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setPage(1);
  };

  const handleToggleGenre = (genre: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((item) => item !== genre) : [...prev, genre]
    );
    setPage(1);
  };

  const handleStatusChange = (nextStatus: string) => {
    setStatus(nextStatus);
    setPage(1);
  };

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSelectedGenres([]);
    setStatus('');
    setDate('');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    selectedGenres.length > 0 ||
    Boolean(status) ||
    Boolean(date);

  return (
    <div className="movies-page">
      {/* Tiêu đề trang */}
      <div className="movies-page__header">
        <div>
          <h1 className="movies-page__title">Danh sách phim</h1>
          <p className="movies-page__subtitle">
            Tìm kiếm theo tên phim, lọc nhiều thể loại hoặc tra cứu lịch chiếu theo ngày.
          </p>
        </div>

        {!loading && !error && (
          <span className="movies-page__count">
            Tìm thấy{' '}
            <strong className="movies-page__count-value">{pagination.totalItems}</strong> bộ phim
          </span>
        )}
      </div>

      {/* Khu vực Tìm kiếm & Bộ lọc */}
      <section aria-label="Bộ lọc tìm kiếm phim" className="movies-page__filter">
        <div className="movies-page__filter-grid">
          {/* Ô tìm kiếm kết hợp useDebounce */}
          <div className="movies-page__input-wrap movies-page__search-col">
            <Search className="movies-page__input-icon movies-page__input-icon--search" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Nhập tên phim cần tìm..."
              aria-label="Tìm kiếm tên phim"
              className="movies-page__input movies-page__input--search"
            />
          </div>

          {/* Lọc trạng thái */}
          <div className="movies-page__status-col">
            <select
              value={status}
              onChange={(e) => handleStatusChange(e.target.value)}
              aria-label="Lọc theo trạng thái chiếu"
              className="movies-page__select"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="now_showing">Đang chiếu</option>
              <option value="coming_soon">Sắp chiếu</option>
            </select>
          </div>

          {/* Lọc ngày chiếu */}
          <div className="movies-page__input-wrap movies-page__date-col">
            <Calendar className="movies-page__input-icon movies-page__input-icon--date" />
            <input
              type="date"
              value={date}
              onChange={(e) => handleDateChange(e.target.value)}
              aria-label="Lọc theo ngày chiếu"
              className="movies-page__input movies-page__input--date"
            />
          </div>

          {/* Nút đặt lại bộ lọc */}
          <div className="movies-page__reset-col">
            <Button
              variant="outline"
              size="md"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              className="movies-page__reset-btn"
            >
              <RotateCcw className="movies-page__btn-icon" />
              Đặt lại
            </Button>
          </div>
        </div>

        {/* Chọn nhiều thể loại ($in) */}
        <div className="movies-page__genres-row">
          <span className="movies-page__genres-label">Thể loại:</span>
          {GENRE_OPTIONS.map((genre) => {
            const isSelected = selectedGenres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => handleToggleGenre(genre)}
                aria-pressed={isSelected}
                className={`movies-page__genre-chip ${
                  isSelected ? 'movies-page__genre-chip--active' : ''
                }`.trim()}
              >
                {genre}
              </button>
            );
          })}
        </div>
      </section>

      {/* Kết quả hiển thị */}
      {loading && <Spinner label="Đang tải danh sách phim..." />}

      {error && (
        <div className="movies-page__error">
          Lỗi tải dữ liệu ({error}). Vui lòng thử lại sau.
        </div>
      )}

      {!loading && !error && movies.length === 0 && (
        <div className="movies-page__empty">
          <Film className="movies-page__empty-icon" />
          <h2 className="movies-page__empty-title">Không tìm thấy phim phù hợp</h2>
          <p className="movies-page__empty-desc">
            Thử thay đổi từ khóa tìm kiếm, chọn ngày chiếu khác hoặc đặt lại bộ lọc hiện tại.
          </p>
          {hasActiveFilters && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleResetFilters}
              className="movies-page__empty-btn"
            >
              Xóa toàn bộ bộ lọc
            </Button>
          )}
        </div>
      )}

      {!loading && !error && movies.length > 0 && (
        <>
          <div className="movies-page__grid">
            {movies.map((movie) => (
              <MovieCard key={movie._id} movie={movie} />
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(newPage) => {
              setPage(newPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </>
      )}
    </div>
  );
};
