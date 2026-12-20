import { useEffect, useMemo, useState, type FormEvent } from 'react';
import axiosClient from '../../api/axiosClient';
import type { IRoom } from '../../types';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import './ManageRoomsPage.css';

interface RoomForm {
  name: string;
  rows: number | '';
  cols: number | '';
  vipRows: string[];
  normalPrice: number | '';
  vipPrice: number | '';
}

const blank: RoomForm = {
  name: '',
  rows: 6,
  cols: 8,
  vipRows: [],
  normalPrice: 80000,
  vipPrice: 120000,
};

export const ManageRoomsPage = () => {
  const [rooms, setRooms] = useState<IRoom[]>([]);
  const [form, setForm] = useState<RoomForm>(blank);
  const [editing, setEditing] = useState<IRoom | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const { data } = await axiosClient.get('/rooms');
      setRooms(data.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được phòng');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const previewRows = Math.max(0, Math.min(15, Number(form.rows) || 0));
  const previewCols = Math.max(0, Math.min(16, Number(form.cols) || 0));

  const seatRows = useMemo(
    () =>
      Array.from({ length: previewRows }, (_, r) => {
        const label = String.fromCharCode(65 + r);
        return {
          label,
          vip: form.vipRows.includes(label),
        };
      }),
    [previewRows, form.vipRows]
  );

  const start = (room?: IRoom) => {
    setEditing(room || null);
    setForm(
      room
        ? {
            name: room.name,
            rows: room.rows,
            cols: room.cols,
            vipRows: room.vipRows,
            normalPrice: room.normalPrice,
            vipPrice: room.vipPrice,
          }
        : blank
    );
    setError('');
    setOpen(true);
  };

  const handleRowsChange = (rawValue: string) => {
    if (rawValue === '') {
      setForm((prev) => ({ ...prev, rows: '' }));
      return;
    }
    const nextRows = Number(rawValue);
    if (Number.isNaN(nextRows)) {
      return;
    }
    setForm((prev) => ({
      ...prev,
      rows: nextRows,
      vipRows:
        nextRows >= 4
          ? prev.vipRows.filter((row) => row.charCodeAt(0) - 64 <= nextRows)
          : prev.vipRows,
    }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const rows = Number(form.rows);
    const cols = Number(form.cols);
    const normalPrice = Number(form.normalPrice);
    const vipPrice = Number(form.vipPrice);

    if (!Number.isInteger(rows) || rows < 4 || rows > 15) {
      setError('Số hàng ghế phải từ 4 đến 15');
      return;
    }
    if (!Number.isInteger(cols) || cols < 4 || cols > 16) {
      setError('Số ghế mỗi hàng phải từ 4 đến 16');
      return;
    }
    if (!Number.isFinite(normalPrice) || normalPrice <= 0) {
      setError('Giá ghế thường phải lớn hơn 0');
      return;
    }
    if (!Number.isFinite(vipPrice) || vipPrice <= 0) {
      setError('Giá ghế VIP phải lớn hơn 0');
      return;
    }

    const payload = {
      name: form.name.trim(),
      rows,
      cols,
      vipRows: form.vipRows.filter((row) => row.charCodeAt(0) - 64 <= rows),
      normalPrice,
      vipPrice,
    };

    setBusy(true);
    try {
      if (editing) {
        await axiosClient.put(`/rooms/${editing._id}`, payload);
      } else {
        await axiosClient.post('/rooms', payload);
      }
      setOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lưu phòng thất bại');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (room: IRoom) => {
    if (!confirm(`Xóa ${room.name}?`)) return;
    try {
      await axiosClient.delete(`/rooms/${room._id}`);
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Xóa thất bại');
    }
  };

  return (
    <section className="manage-rooms-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1 className="manage-rooms-page__title">Quản lý phòng chiếu</h1>
        <Button onClick={() => start()}>Thêm phòng</Button>
      </div>

      {error && !open && (
        <p role="alert" style={{ color: 'var(--status-danger-text)', marginTop: 12 }}>
          {error}
        </p>
      )}

      <div style={{ overflowX: 'auto', marginTop: 20 }}>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Tên phòng', 'Kích thước', 'Hàng VIP', 'Giá thường', 'Giá VIP', ''].map((x) => (
                <th key={x} style={{ padding: 10, borderBottom: '1px solid var(--border-line)' }}>
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => (
              <tr key={r._id}>
                <td style={{ padding: 10 }}>{r.name}</td>
                <td style={{ padding: 10 }}>
                  {r.rows} × {r.cols}
                </td>
                <td style={{ padding: 10 }}>{r.vipRows.join(', ') || '—'}</td>
                <td style={{ padding: 10 }}>{r.normalPrice.toLocaleString('vi-VN')}đ</td>
                <td style={{ padding: 10 }}>{r.vipPrice.toLocaleString('vi-VN')}đ</td>
                <td style={{ padding: 10, whiteSpace: 'nowrap' }}>
                  <Button size="sm" variant="outline" onClick={() => start(r)}>
                    Sửa
                  </Button>{' '}
                  <Button size="sm" variant="outline" onClick={() => void remove(r)}>
                    Xóa
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rooms.length && (
          <p className="manage-rooms-page__text" style={{ marginTop: 12 }}>
            Chưa có phòng chiếu.
          </p>
        )}
      </div>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Sửa phòng chiếu' : 'Thêm phòng chiếu'}
      >
        <form
          onSubmit={submit}
          style={{ display: 'grid', gap: 12, padding: 16, maxHeight: '75vh', overflowY: 'auto' }}
        >
          <Input
            label="Tên phòng"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Số hàng (4–15)"
            type="number"
            min="4"
            max="15"
            required
            value={form.rows}
            onChange={(e) => handleRowsChange(e.target.value)}
          />
          <Input
            label="Số ghế mỗi hàng (4–16)"
            type="number"
            min="4"
            max="16"
            required
            value={form.cols}
            onChange={(e) =>
              setForm({
                ...form,
                cols: e.target.value === '' ? '' : Number(e.target.value),
              })
            }
          />
          <fieldset style={{ border: '1px solid var(--border-line)', borderRadius: 8, padding: 10 }}>
            <legend style={{ padding: '0 6px', fontSize: '0.875rem', color: 'var(--text-ink)' }}>
              Chọn hàng VIP
            </legend>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {seatRows.map(({ label, vip }) => (
                <label
                  key={label}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.875rem' }}
                >
                  <input
                    type="checkbox"
                    checked={vip}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        vipRows: e.target.checked
                          ? [...form.vipRows, label]
                          : form.vipRows.filter((x) => x !== label),
                      })
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <Input
            label="Giá ghế thường"
            type="number"
            min="1"
            required
            value={form.normalPrice}
            onChange={(e) =>
              setForm({
                ...form,
                normalPrice: e.target.value === '' ? '' : Number(e.target.value),
              })
            }
          />
          <Input
            label="Giá ghế VIP"
            type="number"
            min="1"
            required
            value={form.vipPrice}
            onChange={(e) =>
              setForm({
                ...form,
                vipPrice: e.target.value === '' ? '' : Number(e.target.value),
              })
            }
          />

          <div>
            <strong>Xem trước sơ đồ ghế</strong>
            <div
              style={{
                display: 'grid',
                gap: 6,
                overflowX: 'auto',
                padding: 12,
                backgroundColor: 'var(--bg-surface-alt)',
                borderRadius: 8,
                marginTop: 8,
              }}
            >
              <div
                style={{
                  textAlign: 'center',
                  letterSpacing: 4,
                  marginBottom: 8,
                  color: 'var(--text-muted)',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                MÀN HÌNH
              </div>
              {seatRows.map((row) => (
                <div
                  key={row.label}
                  style={{ display: 'flex', gap: 5, justifyContent: 'center', alignItems: 'center' }}
                >
                  <small style={{ color: 'var(--text-muted)', width: 16, textAlign: 'center' }}>
                    {row.label}
                  </small>
                  {Array.from({ length: previewCols }, (_, c) => (
                    <span
                      key={c}
                      title={`${row.label}${c + 1} ${row.vip ? 'VIP' : 'Thường'}`}
                      style={{
                        width: 23,
                        height: 21,
                        borderRadius: 5,
                        backgroundColor: row.vip ? 'var(--seat-vip)' : 'var(--seat-normal)',
                        border: row.vip
                          ? '1px solid var(--brand-accent)'
                          : '1px solid var(--border-line)',
                        color: 'var(--text-ink)',
                        fontSize: 9,
                        fontWeight: 600,
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {c + 1}
                    </span>
                  ))}
                </div>
              ))}
            </div>
            <small
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 12,
                marginTop: 6,
                color: 'var(--text-muted)',
              }}
            >
              <span>
                Ghế thường{' '}
                <i
                  style={{
                    display: 'inline-block',
                    width: 10,
                    height: 10,
                    borderRadius: 2,
                    backgroundColor: 'var(--seat-normal)',
                    border: '1px solid var(--border-line)',
                  }}
                />
              </span>
              <span>
                Ghế VIP{' '}
                <i
                  style={{
                    display: 'inline-block',
                    width: 10,
                    height: 10,
                    borderRadius: 2,
                    backgroundColor: 'var(--seat-vip)',
                    border: '1px solid var(--brand-accent)',
                  }}
                />
              </span>
            </small>
          </div>

          {error && (
            <p role="alert" style={{ color: 'var(--status-danger-text)', margin: 0, fontSize: '0.875rem' }}>
              {error}
            </p>
          )}
          <Button type="submit" isLoading={busy}>
            Lưu phòng
          </Button>
        </form>
      </Modal>
    </section>
  );
};
