import Coupon from '../models/Coupon.js';

export const validateCoupon = async (req, res, next) => {
  try {
    const { code, totalPrice } = req.body;

    // 1. Kiểm tra dữ liệu đầu vào
    if (!code || typeof code !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập mã giảm giá',
      });
    }

    if (typeof totalPrice !== 'number' || totalPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Giá trị đơn hàng không hợp lệ',
      });
    }

    // 2. Tìm mã giảm giá còn hiệu lực
    const coupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
      isActive: true,
      expiresAt: { $gt: new Date() },
    });

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Mã giảm giá không tồn tại, đã bị khóa hoặc hết hạn',
      });
    }

    // 3. Tính số tiền được giảm
    const discountAmount = Math.min(
      Math.round(totalPrice * coupon.discountPercent / 100),
      coupon.maxDiscount
    );

    // 4. Trả kết quả
    return res.status(200).json({
      success: true,
      message: 'Áp dụng mã giảm giá thành công',
      data: {
        code: coupon.code,
        discountPercent: coupon.discountPercent,
        discountAmount,
        totalPrice: totalPrice - discountAmount,
      },
    });
  } catch (error) {
    return next(error);
  }
};