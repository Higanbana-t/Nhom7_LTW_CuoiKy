import mongoose from 'mongoose';
import { z } from 'zod';
import Room from '../models/Room.js';
import Showtime from '../models/Showtime.js';

const roomSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên phòng'),
  rows: z.coerce.number().int().min(4).max(15),
  cols: z.coerce.number().int().min(4).max(16),
  vipRows: z.array(z.string().regex(/^[A-O]$/)).default([]),
  normalPrice: z.coerce.number().positive('Giá ghế thường phải lớn hơn 0'),
  vipPrice: z.coerce.number().positive('Giá ghế VIP phải lớn hơn 0'),
}).superRefine((room, ctx) => {
  if (new Set(room.vipRows).size !== room.vipRows.length || room.vipRows.some((row) => row.charCodeAt(0) - 64 > room.rows)) {
    ctx.addIssue({ code: 'custom', path: ['vipRows'], message: 'Hàng VIP phải là các hàng duy nhất có trong phòng' });
  }
});

const validationError = (res, error) => res.status(400).json({ success: false, message: 'Thông tin phòng không hợp lệ', errors: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })) });

export const getRooms = async (_req, res, next) => {
  try { return res.json({ success: true, data: await Room.find().sort({ name: 1 }) }); } catch (error) { return next(error); }
};

export const getRoomById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'ID phòng không hợp lệ' });
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: 'Không tìm thấy phòng chiếu' });
    return res.json({ success: true, data: room });
  } catch (error) { return next(error); }
};

export const createRoom = async (req, res, next) => {
  try {
    const parsed = roomSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    return res.status(201).json({ success: true, message: 'Tạo phòng chiếu thành công', data: await Room.create(parsed.data) });
  } catch (error) { return next(error); }
};

export const updateRoom = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'ID phòng không hợp lệ' });
    const parsed = roomSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    const existingRoom = await Room.findById(req.params.id);
    if (!existingRoom) return res.status(404).json({ success: false, message: 'Không tìm thấy phòng chiếu' });

    if (parsed.data.rows < existingRoom.rows || parsed.data.cols < existingRoom.cols) {
      const futureBookedShowtimes = await Showtime.find({
        roomId: existingRoom._id,
        startTime: { $gte: new Date() },
        'bookedSeats.0': { $exists: true },
      }).select('bookedSeats');

      if (futureBookedShowtimes.length > 0) {
        const hasOutOfBoundsSeat = futureBookedShowtimes.some((st) =>
          st.bookedSeats.some((code) => {
            const match = String(code).match(/^([A-Z]+)(\d+)$/);
            if (!match) return true;
            const rowNum = [...match[1]].reduce((sum, ch) => sum * 26 + ch.charCodeAt(0) - 64, 0);
            const colNum = Number(match[2]);
            return rowNum > parsed.data.rows || colNum > parsed.data.cols;
          })
        );
        if (hasOutOfBoundsSeat) {
          return res.status(409).json({
            success: false,
            message: 'Không thể thu nhỏ kích thước phòng vì có suất chiếu sắp tới đã đặt ghế nằm ngoài kích thước mới',
          });
        }
        return res.status(409).json({
          success: false,
          message: 'Không thể thu nhỏ kích thước phòng vì có suất chiếu sắp tới đã có khách đặt ghế',
        });
      }
    }

    const room = await Room.findByIdAndUpdate(req.params.id, parsed.data, { new: true, runValidators: true });
    return res.json({ success: true, message: 'Cập nhật phòng chiếu thành công', data: room });
  } catch (error) { return next(error); }
};

export const deleteRoom = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'ID phòng không hợp lệ' });
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: 'Không tìm thấy phòng chiếu' });
    if (await Showtime.exists({ roomId: room._id })) return res.status(409).json({ success: false, message: 'Không thể xóa phòng đang có suất chiếu' });
    await room.deleteOne();
    return res.json({ success: true, message: 'Xóa phòng chiếu thành công', data: room });
  } catch (error) { return next(error); }
};
