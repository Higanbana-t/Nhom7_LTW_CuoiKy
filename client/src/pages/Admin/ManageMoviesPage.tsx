import { useCallback, useEffect, useState, type FormEvent } from 'react';
import axiosClient from '../../api/axiosClient';
import type { IMovie } from '../../types';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import './ManageMoviesPage.css';

interface MovieForm {
  title: string;
  description: string;
  director: string;
  castText: string;
  genresText: string;
  duration: number;
  releaseDate: string;
  status: IMovie['status'];
  posterUrl: string;
  trailerUrl: string;
  rating: number;
}

interface MoviesPaginatedPayload {
  data?: IMovie[];
  pagination?: {
    page?: number;
    limit?: number;
    totalItems?: number;
    totalPages?: number;
  };
}

const PAGE_LIMIT = 8;

const empty: MovieForm = {
  title: '',
  description: '',
  director: '',
  castText: '',
  genresText: '',
  duration: 90,
  releaseDate: '',
  status: 'now_showing',
  posterUrl: '',
  trailerUrl: '',
  rating: 8,
};

const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : 'Đã xảy ra lỗi';

const selectStyle = {
  width: '100%',
  marginTop: 6,
  borderRadius: '0.5rem',
  border: '1px solid var(--border-line)',
  backgroundColor: 'var(--bg-surface)',
  color: 'var(--text-ink)',
  padding: '0.5rem 0.75rem',
  fontSize: '0.875rem',
};

export const ManageMoviesPage = () => {
  const [movies, setMovies] = useState<IMovie[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [form, setForm] = useState<MovieForm>(empty);
  const [editing, setEditing] = useState<IMovie | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (targetPage: number) => {
    try {
      const { data } = await axiosClient.get<MoviesPaginatedPayload>('/movies', {
        params: { page: targetPage, limit: PAGE_LIMIT },
      });
      const list = Array.isArray(data.data) ? data.data : [];
      setMovies(list);
      setTotalItems(Number(data.pagination?.totalItems ?? list.length));
      setTotalPages(Math.max(1, Number(data.pagination?.totalPages ?? 1)));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    void load(page);
  }, [load, page]);

  const start = (movie?: IMovie) => {
    setEditing(movie || null);
    setForm(
      movie
        ? {
            title: movie.title,
            description: movie.description,
            director: movie.director,
            castText: Array.isArray(movie.cast) ? movie.cast.join(', ') : '',
            genresText: Array.isArray(movie.genres) ? movie.genres.join(', ') : '',
            duration: movie.duration,
            releaseDate: String(movie.releaseDate).slice(0, 10),
            status: movie.status,
            posterUrl: movie.posterUrl,
            trailerUrl: movie.trailerUrl || '',
            rating: movie.rating ?? 8,
          }
        : empty
    );
    setError('');
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cast = form.castText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const genres = form.genresText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const duration = Number(form.duration);
    const rating = Number(form.rating);

    if (cast.length === 0) {
      setError('Vui lòng nhập ít nhất một diễn viên');
      return;
    }
    if (!Number.isFinite(duration) || duration <= 0) {
      setError('Thời lượng phim phải lớn hơn 0');
      return;
    }
    if (!Number.isFinite(rating) || rating < 0 || rating > 10) {
      setError('Điểm đánh giá phải từ 0 đến 10');
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      director: form.director.trim(),
      cast,
      genres,
      duration,
      releaseDate: form.releaseDate,
      status: form.status,
      posterUrl: form.posterUrl.trim(),
      trailerUrl: form.trailerUrl.trim(),
      rating,
    };

    setBusy(true);
    try {
      if (editing) {
        await axiosClient.put(`/movies/${editing._id}`, payload);
      } else {
        await axiosClient.post('/movies', payload);
      }
      setOpen(false);
      await load(page);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (movie: IMovie) => {
    if (!window.confirm(`Xóa phim “${movie.title}”?`)) return;
    try {
      await axiosClient.delete(`/movies/${movie._id}`);
      if (movies.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      } else {
        await load(page);
      }
    } catch (e) {
      window.alert(errorMessage(e));
    }
  };

  return (
    <section className="manage-movies-page">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 className="manage-movies-page__title">Quản lý phim</h1>
          <p className="manage-movies-page__text">
            Tổng cộng {totalItems} phim — Trang {page}/{totalPages}
          </p>
        </div>
        <Button onClick={() => start()}>Thêm phim</Button>
      </div>

      {error && !open && (
        <p role="alert" style={{ color: 'var(--status-danger-text)', marginTop: 12 }}>
          {error}
        </p>
      )}

      <div style={{ overflowX: 'auto', marginTop: 20 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr>
              {['Poster', 'Tên phim', 'Thời lượng', 'Điểm', 'Khởi chiếu', 'Trạng thái', ''].map(
                (heading) => (
                  <th
                    key={heading}
                    style={{ padding: 10, borderBottom: '1px solid var(--border-line)' }}
                  >
                    {heading}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {movies.map((m) => (
              <tr key={m._id}>
                <td style={{ padding: 10 }}>
                  <img
                    src={m.posterUrl}
                    alt=""
                    style={{ width: 48, height: 68, objectFit: 'cover', borderRadius: 6 }}
                  />
                </td>
                <td style={{ padding: 10 }}>{m.title}</td>
                <td style={{ padding: 10 }}>{m.duration} phút</td>
                <td style={{ padding: 10 }}>{Number(m.rating ?? 0).toFixed(1)}</td>
                <td style={{ padding: 10 }}>
                  {new Date(m.releaseDate).toLocaleDateString('vi-VN')}
                </td>
                <td style={{ padding: 10 }}>
                  {m.status === 'now_showing' ? 'Đang chiếu' : 'Sắp chiếu'}
                </td>
                <td style={{ padding: 10, whiteSpace: 'nowrap' }}>
                  <Button variant="outline" size="sm" onClick={() => start(m)}>
                    Sửa
                  </Button>{' '}
                  <Button variant="outline" size="sm" onClick={() => void remove(m)}>
                    Xóa
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!movies.length && (
          <p className="manage-movies-page__text" style={{ marginTop: 12 }}>
            Chưa có phim.
          </p>
        )}
      </div>

      <div style={{ marginTop: 20 }}>
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Sửa phim' : 'Thêm phim'}
      >
        <form
          onSubmit={submit}
          style={{ display: 'grid', gap: 12, padding: 16, maxHeight: '70vh', overflowY: 'auto' }}
        >
          <Input
            label="Tên phim"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <Input
            label="Mô tả"
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <Input
            label="Đạo diễn"
            required
            value={form.director}
            onChange={(e) => setForm({ ...form, director: e.target.value })}
          />
          <Input
            label="Diễn viên (phân cách dấu phẩy)"
            required
            placeholder="Ví dụ: Timothée Chalamet, Zendaya"
            value={form.castText}
            onChange={(e) => setForm({ ...form, castText: e.target.value })}
          />
          <Input
            label="Thể loại (phân cách dấu phẩy)"
            placeholder="Ví dụ: Hành động, Phiêu lưu"
            value={form.genresText}
            onChange={(e) => setForm({ ...form, genresText: e.target.value })}
          />
          <Input
            label="Thời lượng (phút)"
            type="number"
            min="1"
            required
            value={form.duration}
            onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}
          />
          <Input
            label="Điểm đánh giá (0–10)"
            type="number"
            min="0"
            max="10"
            step="0.1"
            required
            value={form.rating}
            onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
          />
          <Input
            label="Ngày khởi chiếu"
            type="date"
            required
            value={form.releaseDate}
            onChange={(e) => setForm({ ...form, releaseDate: e.target.value })}
          />
          <Input
            label="URL poster"
            type="url"
            required
            value={form.posterUrl}
            onChange={(e) => setForm({ ...form, posterUrl: e.target.value })}
          />
          <Input
            label="URL trailer YouTube"
            value={form.trailerUrl}
            onChange={(e) => setForm({ ...form, trailerUrl: e.target.value })}
          />
          <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-ink)' }}>
            Trạng thái
            <select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as MovieForm['status'] })
              }
              style={selectStyle}
            >
              <option value="now_showing">Đang chiếu</option>
              <option value="coming_soon">Sắp chiếu</option>
            </select>
          </label>
          {error && (
            <p role="alert" style={{ color: 'var(--status-danger-text)', margin: 0, fontSize: '0.875rem' }}>
              {error}
            </p>
          )}
          <Button type="submit" isLoading={busy}>
            {editing ? 'Lưu thay đổi' : 'Tạo phim'}
          </Button>
        </form>
      </Modal>
    </section>
  );
};
