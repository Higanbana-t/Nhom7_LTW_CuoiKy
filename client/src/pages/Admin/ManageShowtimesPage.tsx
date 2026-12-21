import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import axiosClient from '../../api/axiosClient';
import type { IMovie, IRoom, IShowtime } from '../../types';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import './ManageShowtimesPage.css';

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

const filterLabelStyle = {
  display: 'flex',
  flexDirection: 'column' as const,
  fontSize: '0.875rem',
  fontWeight: 500,
  color: 'var(--text-ink)',
  minWidth: 180,
};

export const ManageShowtimesPage = () => {
  const [items, setItems] = useState<IShowtime[]>([]);
  const [movies, setMovies] = useState<IMovie[]>([]);
  const [rooms, setRooms] = useState<IRoom[]>([]);
  const [roomFilter, setRoomFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [movieId, setMovieId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, m, r] = await Promise.all([
        axiosClient.get('/showtimes/admin', {
          params: {
            ...(roomFilter ? { roomId: roomFilter } : {}),
            ...(dateFilter ? { date: dateFilter } : {}),
          },
        }),
        axiosClient.get('/movies', { params: { limit: 50 } }),
        axiosClient.get('/rooms'),
      ]);
      setItems(s.data.data || []);
      setMovies(m.data.data || []);
      setRooms(r.data.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được dữ liệu');
    }
  }, [roomFilter, dateFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const sorted = useMemo(
    () =>
      [...items].sort(
        (a, b) => +new Date(a.startTime) - +new Date(b.startTime)
      ),
    [items]
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await axiosClient.post('/showtimes', {
        movieId,
        roomId,
        startTime: new Date(startTime).toISOString(),
      });
      setOpen(false);
      setMovieId('');
      setRoomId('');
      setStartTime('');
      await load();
    } catch (err) {
      const e2 = err as Error & { status?: number };
      setError(
        e2.status === 409
          ? `Suất chiếu chồng giờ: ${e2.message}`
          : e2.message || 'Tạo suất chiếu thất bại'
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async (s: IShowtime) => {
    if (!confirm('Bạn chắc chắn muốn xóa suất chiếu này?')) return;
    try {
      await axiosClient.delete(`/showtimes/${s._id}`);
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Xóa suất chiếu thất bại');
    }
  };

  return (
    <section className="manage-showtimes-page">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <h1 className="manage-showtimes-page__title">Quản lý suất chiếu</h1>
        <Button
          onClick={() => {
            setError('');
            setOpen(true);
          }}
        >
          Tạo suất chiếu
        </Button>
      </div>

      <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <label style={filterLabelStyle}>
          Phòng
          <select
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            style={selectStyle}
          >
            <option value="">Tất cả</option>
            {rooms.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <div style={{ minWidth: 180 }}>
          <Input
            label="Ngày chiếu"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>
      </div>

      {error && !open && (
        <p role="alert" style={{ color: 'var(--status-danger-text)', marginTop: 12 }}>
          {error}
        </p>
      )}

      <div style={{ overflowX: 'auto', marginTop: 18 }}>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Phim', 'Phòng', 'Bắt đầu', 'Kết thúc', 'Ghế đã đặt', ''].map((x) => (
                <th key={x} style={{ padding: 10, borderBottom: '1px solid var(--border-line)' }}>
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((s) => (
              <tr key={s._id}>
                <td style={{ padding: 10 }}>
                  {typeof s.movieId === 'string' ? s.movieId : s.movieId.title}
                </td>
                <td style={{ padding: 10 }}>
                  {typeof s.roomId === 'string' ? s.roomId : s.roomId.name}
                </td>
                <td style={{ padding: 10 }}>
                  {new Date(s.startTime).toLocaleString('vi-VN')}
                </td>
                <td style={{ padding: 10 }}>
                  {new Date(s.endTime).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
                <td style={{ padding: 10 }}>{s.bookedSeats?.length || 0}</td>
                <td style={{ padding: 10 }}>
                  <Button size="sm" variant="outline" onClick={() => void remove(s)}>
                    Xóa
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!sorted.length && (
          <p className="manage-showtimes-page__text" style={{ marginTop: 12 }}>
            Không có suất chiếu phù hợp.
          </p>
        )}
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Tạo suất chiếu">
        <form onSubmit={submit} style={{ display: 'grid', gap: 14, padding: 16 }}>
          <label style={filterLabelStyle}>
            Phim
            <select
              required
              value={movieId}
              onChange={(e) => setMovieId(e.target.value)}
              style={selectStyle}
            >
              <option value="">Chọn phim</option>
              {movies.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.title} ({m.duration} phút)
                </option>
              ))}
            </select>
          </label>
          <label style={filterLabelStyle}>
            Phòng
            <select
              required
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              style={selectStyle}
            >
              <option value="">Chọn phòng</option>
              {rooms.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <Input
            label="Thời gian bắt đầu"
            type="datetime-local"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
          <p className="manage-showtimes-page__text" style={{ margin: 0 }}>
            Kết thúc tự động sau thời lượng phim và 15 phút dọn phòng.
          </p>
          {error && (
            <div
              role="alert"
              style={{
                padding: 12,
                borderRadius: 8,
                backgroundColor: 'var(--status-danger-tint)',
                border: '1px solid var(--status-danger-border)',
                color: 'var(--status-danger-text)',
                fontSize: '0.875rem',
              }}
            >
              {error}
            </div>
          )}
          <Button type="submit" isLoading={busy}>
            Tạo suất chiếu
          </Button>
        </form>
      </Modal>
    </section>
  );
};
