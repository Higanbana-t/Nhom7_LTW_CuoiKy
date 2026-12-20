import crypto from 'crypto';
import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Showtime from '../models/Showtime.js';
import Coupon from '../models/Coupon.js';
import Room from '../models/Room.js';
export const createBooking = async (req, res, next) => {
  let reservedSeats = [];

  try {
    const { showtimeId, seats, couponCode } = req.body;

    // 1. Kiểm tra dữ liệu đầu vào
    if (!showtimeId || !mongoose.isValidObjectId(showtimeId)) {
      return res.status(400).json({
        success: false,
        message: 'ID suất chiếu không hợp lệ',
      });
    }

    if (!Array.isArray(seats) || seats.length === 0 || seats.length > 8) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn từ 1 đến 8 ghế',
      });
    }

    const seatCodes = seats.map((seat) => seat.code?.trim().toUpperCase());

    if (seatCodes.some((code) => !code) || new Set(seatCodes).size !== seatCodes.length) {
      return res.status(400).json({
        success: false,
        message: 'Danh sách ghế không hợp lệ hoặc bị trùng',
      });
    }

    // 2. Lấy thông tin suất chiếu và phòng chiếu
    const showtime = await Showtime.findById(showtimeId).populate('roomId');

    if (!showtime || !showtime.roomId) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy suất chiếu hoặc phòng chiếu',
      });
    }

    const room = showtime.roomId;

    // 3. Kiểm tra ghế và tính giá
    const bookingSeats = [];

    for (const code of seatCodes) {
      const match = code.match(/^([A-Z]+)(\d+)$/);

      if (!match) {
        return res.status(400).json({
          success: false,
          message: `Ghế ${code} không hợp lệ`,
        });
      }

      const row = match[1];
      const col = Number(match[2]);

      const rowNumber = [...row].reduce(
        (total, char) => total * 26 + char.charCodeAt(0) - 64,
        0
      );

      if (rowNumber > room.rows || col < 1 || col > room.cols) {
        return res.status(400).json({
          success: false,
          message: `Ghế ${code} không tồn tại`,
        });
      }

      const isVip = room.vipRows.includes(row);

      bookingSeats.push({
        code,
        type: isVip ? 'vip' : 'normal',
        price: isVip ? room.vipPrice : room.normalPrice,
      });
    }

    // 4. Tính tổng tiền
    const subtotal = bookingSeats.reduce(
      (total, seat) => total + seat.price,
      0
    );

    let discountAmount = 0;
    let appliedCoupon = null;

    // 5. Kiểm tra mã giảm giá
    if (couponCode && couponCode.trim()) {
      appliedCoupon = await Coupon.findOne({
        code: couponCode.trim().toUpperCase(),
        isActive: true,
        expiresAt: { $gt: new Date() },
      });

      if (!appliedCoupon) {
        return res.status(400).json({
          success: false,
          message: 'Mã giảm giá không hợp lệ hoặc đã hết hạn',
        });
      }

      discountAmount = Math.min(
        Math.round(subtotal * appliedCoupon.discountPercent / 100),
        appliedCoupon.maxDiscount
      );
    }

    const totalPrice = subtotal - discountAmount;

    // 6. Kiểm tra và giữ ghế, tránh đặt trùng
    const updatedShowtime = await Showtime.findOneAndUpdate(
      {
        _id: showtimeId,
        bookedSeats: { $nin: seatCodes },
      },
      {
        $addToSet: {
          bookedSeats: { $each: seatCodes },
        },
      },
      { new: true }
    );

    if (!updatedShowtime) {
      return res.status(409).json({
        success: false,
        message: 'Một hoặc nhiều ghế đã được người khác đặt',
      });
    }

    reservedSeats = seatCodes;

    // 7. Tạo vé
    const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const booking = await Booking.create({
      bookingCode: `MC${Date.now()}${randomSuffix}`,
      userId: req.user.id,
      showtimeId,
      seats: bookingSeats,
      couponCode: appliedCoupon ? appliedCoupon.code : null,
      discountAmount,
      totalPrice,
      status: 'confirmed',
    });

    return res.status(201).json({
      success: true,
      message: 'Đặt vé thành công',
      data: booking,
    });
  } catch (error) {
    // Nếu tạo vé thất bại thì trả ghế về trạng thái trống
    if (reservedSeats.length > 0) {
      await Showtime.updateOne(
        { _id: req.body.showtimeId },
        { $pull: { bookedSeats: { $in: reservedSeats } } }
      );
    }

    return next(error);
  }
};

// Lấy danh sách vé của người dùng
export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({
      userId: req.user.id,
    })
      .populate({
        path: 'showtimeId',
        populate: [
          { path: 'movieId' },
          { path: 'roomId' },
        ],
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    return next(error);
  }
};

// Hủy vé
export const cancelBooking = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'ID vé không hợp lệ',
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      userId: req.user.id,
      status: 'confirmed',
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy vé hoặc vé đã bị hủy',
      });
    }

    const showtime = await Showtime.findById(booking.showtimeId);

    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy suất chiếu',
      });
    }

    const twoHours = 2 * 60 * 60 * 1000;

    if (new Date(showtime.startTime).getTime() - Date.now() < twoHours) {
      return res.status(400).json({
        success: false,
        message: 'Chỉ được hủy vé trước giờ chiếu ít nhất 2 tiếng',
      });
    }

    // Trả ghế về trạng thái trống
    const seatCodes = booking.seats.map((seat) => seat.code);

    await Showtime.updateOne(
      { _id: showtime._id },
      { $pull: { bookedSeats: { $in: seatCodes } } }
    );

    booking.status = 'cancelled';
    await booking.save();

    await booking.populate({
      path: 'showtimeId',
      populate: [
        { path: 'movieId' },
        { path: 'roomId' },
      ],
    });

    return res.status(200).json({
      success: true,
      message: 'Hủy vé thành công',
      data: booking,
    });
  } catch (error) {
    return next(error);
  }
};