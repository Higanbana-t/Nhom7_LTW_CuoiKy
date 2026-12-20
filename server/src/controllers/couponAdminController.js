import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";

const normalizeCode = (code) =>
  typeof code === "string" ? code.trim().toUpperCase() : "";

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const parseCouponExpiresAt = (rawValue) => {
  if (rawValue === null || rawValue === undefined || rawValue === "") {
    return new Date("invalid");
  }
  if (typeof rawValue === "string" && DATE_ONLY_REGEX.test(rawValue.trim())) {
    const trimmed = rawValue.trim();
    const [year, month, day] = trimmed.split("-").map(Number);
    const parsed = new Date(`${trimmed}T23:59:59.999+07:00`);
    if (Number.isNaN(parsed.getTime())) {
      return parsed;
    }
    const vnDate = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
    if (
      vnDate.getUTCFullYear() !== year ||
      vnDate.getUTCMonth() + 1 !== month ||
      vnDate.getUTCDate() !== day
    ) {
      return new Date("invalid");
    }
    return parsed;
  }
  return new Date(rawValue);
};

export const getCoupons = async (_req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      data: coupons,
    });
  } catch (err) {
    return next(err);
  }
};

export const createCoupon = async (req, res, next) => {
  try {
    const code = normalizeCode(req.body?.code);
    const discountPercent = Number(req.body?.discountPercent);
    const maxDiscount = Number(req.body?.maxDiscount);
    const expiresAt = parseCouponExpiresAt(req.body?.expiresAt);
    const isActive =
      req.body?.isActive === undefined ? true : Boolean(req.body.isActive);

    if (!code) {
      return res.status(400).json({
        success: false,
        message: "Mã giảm giá là bắt buộc",
      });
    }

    if (
      !Number.isFinite(discountPercent) ||
      discountPercent < 1 ||
      discountPercent > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Phần trăm giảm giá phải nằm trong khoảng 1 đến 100",
      });
    }

    if (!Number.isFinite(maxDiscount) || maxDiscount < 0) {
      return res.status(400).json({
        success: false,
        message: "Mức giảm tối đa phải lớn hơn hoặc bằng 0",
      });
    }

    if (Number.isNaN(expiresAt.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Ngày hết hạn không hợp lệ",
      });
    }

    const existing = await Coupon.findOne({ code });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Mã giảm giá ${code} đã tồn tại`,
      });
    }

    const coupon = await Coupon.create({
      code,
      discountPercent,
      maxDiscount,
      expiresAt,
      isActive,
    });

    return res.status(201).json({
      success: true,
      data: coupon,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Mã giảm giá đã tồn tại",
      });
    }
    return next(err);
  }
};

export const updateCoupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "ID mã giảm giá không hợp lệ",
      });
    }

    const updateFields = {};

    if (req.body?.code !== undefined) {
      const code = normalizeCode(req.body.code);
      if (!code) {
        return res.status(400).json({
          success: false,
          message: "Mã giảm giá không được để trống",
        });
      }
      const duplicate = await Coupon.findOne({ code, _id: { $ne: id } });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: `Mã giảm giá ${code} đã tồn tại`,
        });
      }
      updateFields.code = code;
    }

    if (req.body?.discountPercent !== undefined) {
      const discountPercent = Number(req.body.discountPercent);
      if (
        !Number.isFinite(discountPercent) ||
        discountPercent < 1 ||
        discountPercent > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Phần trăm giảm giá phải nằm trong khoảng 1 đến 100",
        });
      }
      updateFields.discountPercent = discountPercent;
    }

    if (req.body?.maxDiscount !== undefined) {
      const maxDiscount = Number(req.body.maxDiscount);
      if (!Number.isFinite(maxDiscount) || maxDiscount < 0) {
        return res.status(400).json({
          success: false,
          message: "Mức giảm tối đa phải lớn hơn hoặc bằng 0",
        });
      }
      updateFields.maxDiscount = maxDiscount;
    }

    if (req.body?.expiresAt !== undefined) {
      const expiresAt = parseCouponExpiresAt(req.body.expiresAt);
      if (Number.isNaN(expiresAt.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Ngày hết hạn không hợp lệ",
        });
      }
      updateFields.expiresAt = expiresAt;
    }

    if (req.body?.isActive !== undefined) {
      updateFields.isActive = Boolean(req.body.isActive);
    }

    const updated = await Coupon.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy mã giảm giá",
      });
    }

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Mã giảm giá đã tồn tại",
      });
    }
    return next(err);
  }
};

export const deleteCoupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "ID mã giảm giá không hợp lệ",
      });
    }

    const deleted = await Coupon.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy mã giảm giá",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Đã xóa mã giảm giá",
    });
  } catch (err) {
    return next(err);
  }
};