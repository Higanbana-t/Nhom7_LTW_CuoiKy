import { useCallback, useEffect, useState, type FormEvent } from "react";
import axiosClient, { type NormalizedApiError } from "../../api/axiosClient";
import { Modal } from "../../components/common/Modal";
import type { IApiResponse, ICoupon } from "../../types";

interface CouponFormState {
  code: string;
  discountPercent: string;
  maxDiscount: string;
  expiresAt: string;
  isActive: boolean;
}

const EMPTY_FORM: CouponFormState = {
  code: "",
  discountPercent: "10",
  maxDiscount: "50000",
  expiresAt: "",
  isActive: true,
};

const toDateInputValue = (iso?: string): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
};

const formatVnd = (value: number): string =>
  `${new Intl.NumberFormat("vi-VN").format(Number(value) || 0)} đ`;

const formatDate = (iso?: string): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN");
};

export const ManageCouponsPage = () => {
  const [coupons, setCoupons] = useState<ICoupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CouponFormState>(EMPTY_FORM);
  const [confirmDeleteCoupon, setConfirmDeleteCoupon] = useState<ICoupon | null>(null);

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axiosClient.get<IApiResponse<ICoupon[]>>("/coupons");
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setCoupons(list);
    } catch (err: unknown) {
      const apiErr = err as NormalizedApiError;
      setError(apiErr?.message || "Không thể tải danh sách mã giảm giá.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCoupons();
  }, [fetchCoupons]);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const startEdit = (coupon: ICoupon) => {
    if (!coupon._id) return;
    setNotice("");
    setError("");
    setEditingId(coupon._id);
    setForm({
      code: coupon.code,
      discountPercent: String(coupon.discountPercent),
      maxDiscount: String(coupon.maxDiscount),
      expiresAt: toDateInputValue(coupon.expiresAt),
      isActive: coupon.isActive,
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const normalizedCode = form.code.trim().toUpperCase();
    const discountPercent = Number(form.discountPercent);
    const maxDiscount = Number(form.maxDiscount);

    if (!normalizedCode) {
      setError("Vui lòng nhập mã giảm giá.");
      return;
    }
    if (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 100) {
      setError("Phần trăm giảm phải từ 1 đến 100.");
      return;
    }
    if (!Number.isFinite(maxDiscount) || maxDiscount < 0) {
      setError("Mức giảm tối đa phải lớn hơn hoặc bằng 0.");
      return;
    }
    if (!form.expiresAt) {
      setError("Vui lòng chọn ngày hết hạn.");
      return;
    }

    const payload = {
      code: normalizedCode,
      discountPercent,
      maxDiscount,
      expiresAt: form.expiresAt,
      isActive: form.isActive,
    };

    setSubmitting(true);
    try {
      if (editingId) {
        await axiosClient.put<IApiResponse<ICoupon>>(`/coupons/${editingId}`, payload);
        setNotice(`Đã cập nhật mã ${normalizedCode}.`);
      } else {
        await axiosClient.post<IApiResponse<ICoupon>>("/coupons", payload);
        setNotice(`Đã tạo mã ${normalizedCode}.`);
      }
      resetForm();
      await fetchCoupons();
    } catch (err: unknown) {
      const apiErr = err as NormalizedApiError;
      setError(apiErr?.message || "Lưu mã giảm giá thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (coupon: ICoupon) => {
    if (!coupon._id) return;
    setError("");
    setNotice("");
    setBusyId(coupon._id);
    try {
      await axiosClient.put<IApiResponse<ICoupon>>(`/coupons/${coupon._id}`, {
        isActive: !coupon.isActive,
      });
      setNotice(
        `Đã ${!coupon.isActive ? "bật" : "tắt"} mã ${coupon.code}.`
      );
      await fetchCoupons();
    } catch (err: unknown) {
      const apiErr = err as NormalizedApiError;
      setError(apiErr?.message || "Cập nhật trạng thái thất bại.");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteCoupon?._id) return;
    const target = confirmDeleteCoupon;
    setError("");
    setNotice("");
    setBusyId(target._id!);
    try {
      await axiosClient.delete<IApiResponse<null>>(`/coupons/${target._id}`);
      if (editingId === target._id) resetForm();
      setNotice(`Đã xóa mã ${target.code}.`);
      setConfirmDeleteCoupon(null);
      await fetchCoupons();
    } catch (err: unknown) {
      const apiErr = err as NormalizedApiError;
      setError(apiErr?.message || "Xóa mã giảm giá thất bại.");
      setConfirmDeleteCoupon(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-6 bg-canvas text-ink">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Quản lý mã giảm giá
        </h1>
        <p className="mt-1 text-sm text-muted">
          Tạo, chỉnh sửa, bật/tắt trạng thái và xóa mã qua <code>/api/coupons</code>
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-brand"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-accent"
        >
          {notice}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-surface p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="coupon-code" className="text-xs font-medium text-muted">
            Mã giảm giá
          </label>
          <input
            id="coupon-code"
            type="text"
            value={form.code}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
            }
            placeholder="CINEMA20"
            className="rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm text-ink outline-none focus:border-brand"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="coupon-percent" className="text-xs font-medium text-muted">
            Giảm (%)
          </label>
          <input
            id="coupon-percent"
            type="number"
            min={1}
            max={100}
            value={form.discountPercent}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, discountPercent: e.target.value }))
            }
            className="rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm text-ink outline-none focus:border-brand"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="coupon-max" className="text-xs font-medium text-muted">
            Tối đa (đ)
          </label>
          <input
            id="coupon-max"
            type="number"
            min={0}
            step={1000}
            value={form.maxDiscount}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, maxDiscount: e.target.value }))
            }
            className="rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm text-ink outline-none focus:border-brand"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="coupon-expires" className="text-xs font-medium text-muted">
            Hết hạn
          </label>
          <input
            id="coupon-expires"
            type="date"
            value={form.expiresAt}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, expiresAt: e.target.value }))
            }
            className="rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm text-ink outline-none focus:border-brand"
          />
        </div>

        <div className="flex items-end pb-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, isActive: e.target.checked }))
              }
              className="h-4 w-4 accent-brand"
            />
            Kích hoạt
          </label>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-hover disabled:opacity-60"
          >
            {submitting ? "Đang lưu..." : editingId ? "Cập nhật" : "Thêm mã"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm font-medium text-ink transition hover:opacity-85"
            >
              Hủy
            </button>
          )}
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-line bg-surface shadow-xs">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-alt text-xs uppercase text-muted">
              <th className="px-4 py-3">Mã</th>
              <th className="px-4 py-3">Giảm</th>
              <th className="px-4 py-3">Tối đa</th>
              <th className="px-4 py-3">Hết hạn</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  Đang tải danh sách...
                </td>
              </tr>
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  Chưa có mã giảm giá nào.
                </td>
              </tr>
            ) : (
              coupons.map((coupon) => {
                const isBusy = busyId === coupon._id;
                const isExpired =
                  !Number.isNaN(new Date(coupon.expiresAt).getTime()) &&
                  new Date(coupon.expiresAt).getTime() < Date.now();

                return (
                  <tr
                    key={coupon._id ?? coupon.code}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-4 py-3 font-semibold text-ink">
                      {coupon.code}
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {coupon.discountPercent}%
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {formatVnd(coupon.maxDiscount)}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {formatDate(coupon.expiresAt)}
                      {isExpired && (
                        <span className="ml-2 text-xs text-brand">(Hết hạn)</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          coupon.isActive
                            ? "bg-surface-alt text-accent"
                            : "bg-surface-alt text-muted"
                        }`}
                      >
                        {coupon.isActive ? "Đang bật" : "Đã tắt"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleActive(coupon)}
                          className="rounded-lg border border-line bg-surface-alt px-2.5 py-1 text-xs font-medium text-ink hover:opacity-85 disabled:opacity-50"
                        >
                          {coupon.isActive ? "Tắt" : "Bật"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => startEdit(coupon)}
                          className="rounded-lg border border-line bg-surface-alt px-2.5 py-1 text-xs font-medium text-ink hover:opacity-85 disabled:opacity-50"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteCoupon(coupon)}
                          className="rounded-lg bg-brand px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-hover disabled:opacity-50"
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={Boolean(confirmDeleteCoupon)}
        onClose={() => {
          if (!busyId) setConfirmDeleteCoupon(null);
        }}
        title="Xác nhận xóa mã giảm giá"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Bạn có chắc chắn muốn xóa mã giảm giá{" "}
            <strong className="font-bold">{confirmDeleteCoupon?.code}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={Boolean(busyId)}
              onClick={() => setConfirmDeleteCoupon(null)}
              className="rounded-lg border border-line bg-surface-alt px-3.5 py-2 text-sm font-medium text-ink transition hover:opacity-85 disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={Boolean(busyId)}
              onClick={() => void handleConfirmDelete()}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-hover disabled:opacity-50"
            >
              {busyId ? "Đang xóa..." : "Xác nhận xóa"}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
};