import { useEffect, useMemo, useState, type FormEvent } from "react";
import axiosClient from "../../api/axiosClient";
import type { IRoom } from "../../types";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { Modal } from "../../components/common/Modal";
import "./ManageRoomsPage.css";
type Form = {
  name: string;
  rows: number;
  cols: number;
  vipRows: string[];
  normalPrice: number;
  vipPrice: number;
};
const blank: Form = {
  name: "",
  rows: 6,
  cols: 8,
  vipRows: [],
  normalPrice: 80000,
  vipPrice: 120000,
};
export const ManageRoomsPage = () => {
  const [rooms, setRooms] = useState<IRoom[]>([]);
  const [form, setForm] = useState<Form>(blank);
  const [editing, setEditing] = useState<IRoom | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    try {
      const { data } = await axiosClient.get("/rooms");
      setRooms(data.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không tải được phòng");
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const seatRows = useMemo(
    () =>
      Array.from({ length: form.rows }, (_, r) => ({
        label: String.fromCharCode(65 + r),
        vip: form.vipRows.includes(String.fromCharCode(65 + r)),
      })),
    [form.rows, form.vipRows],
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
        : blank,
    );
    setError("");
    setOpen(true);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (editing) await axiosClient.put(`/rooms/${editing._id}`, form);
      else await axiosClient.post("/rooms", form);
      setOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lưu phòng thất bại");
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
      alert(e instanceof Error ? e.message : "Xóa thất bại");
    }
  };
  return (
    <section className="manage-rooms-page">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h1 className="manage-rooms-page__title">Quản lý phòng chiếu</h1>
        <Button onClick={() => start()}>Thêm phòng</Button>
      </div>
      {error && !open && <p role="alert">{error}</p>}
      <div style={{ overflowX: "auto", marginTop: 20 }}>
        <table
          style={{
            width: "100%",
            textAlign: "left",
            borderCollapse: "collapse",
          }}
        >
          <thead>
            <tr>
              {[
                "Tên phòng",
                "Kích thước",
                "Hàng VIP",
                "Giá thường",
                "Giá VIP",
                "",
              ].map((x) => (
                <th key={x} style={{ padding: 10 }}>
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
                <td style={{ padding: 10 }}>{r.vipRows.join(", ") || "—"}</td>
                <td style={{ padding: 10 }}>
                  {r.normalPrice.toLocaleString("vi-VN")}₫
                </td>
                <td style={{ padding: 10 }}>
                  {r.vipPrice.toLocaleString("vi-VN")}₫
                </td>
                <td style={{ padding: 10, whiteSpace: "nowrap" }}>
                  <Button size="sm" variant="outline" onClick={() => start(r)}>
                    Sửa
                  </Button>{" "}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void remove(r)}
                  >
                    Xóa
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rooms.length && <p>Chưa có phòng chiếu.</p>}
      </div>
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={editing ? "Sửa phòng chiếu" : "Thêm phòng chiếu"}
      >
        <form
          onSubmit={submit}
          style={{
            display: "grid",
            gap: 12,
            padding: 16,
            maxHeight: "75vh",
            overflowY: "auto",
          }}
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
            onChange={(e) =>
              setForm({
                ...form,
                rows: Number(e.target.value),
                vipRows: form.vipRows
                  .filter((_, i) => true)
                  .filter(
                    (x) => x.charCodeAt(0) - 64 <= Number(e.target.value),
                  ),
              })
            }
          />
          <Input
            label="Số ghế mỗi hàng (4–16)"
            type="number"
            min="4"
            max="16"
            required
            value={form.cols}
            onChange={(e) => setForm({ ...form, cols: Number(e.target.value) })}
          />
          <fieldset>
            <legend>Chọn hàng VIP</legend>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {seatRows.map(({ label, vip }) => (
                <label key={label}>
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
              setForm({ ...form, normalPrice: Number(e.target.value) })
            }
          />
          <Input
            label="Giá ghế VIP"
            type="number"
            min="1"
            required
            value={form.vipPrice}
            onChange={(e) =>
              setForm({ ...form, vipPrice: Number(e.target.value) })
            }
          />
          <div>
            <strong>Xem trước sơ đồ ghế</strong>
            <div
              style={{
                display: "grid",
                gap: 6,
                overflowX: "auto",
                padding: 12,
                background: "var(--bg-surface-alt)",
                borderRadius: 8,
                marginTop: 8,
              }}
            >
              <div
                style={{
                  textAlign: "center",
                  letterSpacing: 4,
                  marginBottom: 8,
                }}
              >
                MÀN HÌNH
              </div>
              {seatRows.map((row) => (
                <div
                  key={row.label}
                  style={{
                    display: "flex",
                    gap: 5,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <small>{row.label}</small>
                  {Array.from({ length: form.cols }, (_, c) => (
                    <span
                      key={c}
                      title={`${row.label}${c + 1} ${row.vip ? "VIP" : "Thường"}`}
                      style={{
                        width: 23,
                        height: 21,
                        borderRadius: 5,
                        background: row.vip ? "#8b5cf6" : "#64748b",
                        color: "white",
                        fontSize: 9,
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      {c + 1}
                    </span>
                  ))}
                </div>
              ))}
            </div>
            <small>
              Ghế thường <i style={{ color: "#64748b" }}>■</i>　Ghế VIP{" "}
              <i style={{ color: "#8b5cf6" }}>■</i>
            </small>
          </div>
          {error && <p role="alert">{error}</p>}
          <Button type="submit" isLoading={busy}>
            Lưu phòng
          </Button>
        </form>
      </Modal>
    </section>
  );
};
