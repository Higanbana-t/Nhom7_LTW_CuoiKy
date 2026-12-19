import mongoose from 'mongoose';
import { z } from 'zod';
import Movie from '../models/Movie.js';
import Room from '../models/Room.js';
import Showtime from '../models/Showtime.js';

const showtimeSchema = z.object({
  movieId: z.string().refine(mongoose.isValidObjectId, 'Phim không hợp lệ'),
  roomId: z.string().refine(mongoose.isValidObjectId, 'Phòng chiếu không hợp lệ'),
  startTime: z.coerce.date(),
});

export const createShowtime = async (req, res, next) => {
  try {
    const parsed = showtimeSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, message: 'Thông tin suất chiếu không hợp lệ', errors: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })) });
    const { movieId, roomId, startTime } = parsed.data;
    const [movie, room] = await Promise.all([Movie.findById(movieId), Room.findById(roomId)]);
    if (!movie) return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });
    if (!room) return res.status(404).json({ success: false, message: 'Không tìm thấy phòng chiếu' });
    if (startTime <= new Date()) return res.status(400).json({ success: false, message: 'Thời gian chiếu phải ở tương lai' });
    const endTime = new Date(startTime.getTime() + (movie.duration + 15) * 60_000);
    const conflict = await Showtime.findOne({ roomId, startTime: { $lt: endTime }, endTime: { $gt: startTime } }).populate('movieId', 'title');
    if (conflict) return res.status(409).json({ success: false, message: `Suất chiếu bị chồng giờ với ${conflict.movieId?.title || 'suất khác'} (${new Date(conflict.startTime).toLocaleString('vi-VN')} – ${new Date(conflict.endTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})`, conflict: { _id: conflict._id, startTime: conflict.startTime, endTime: conflict.endTime } });
    const showtime = await Showtime.create({ movieId, roomId, startTime, endTime });
    await showtime.populate([{ path: 'movieId', select: 'title duration' }, { path: 'roomId', select: 'name' }]);
    return res.status(201).json({ success: true, message: 'Tạo suất chiếu thành công', data: showtime });
  } catch (error) { return next(error); }
};

export const deleteShowtime = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'ID suất chiếu không hợp lệ' });
    const showtime = await Showtime.findById(req.params.id);
    if (!showtime) return res.status(404).json({ success: false, message: 'Không tìm thấy suất chiếu' });
    if (showtime.bookedSeats.length > 0) return res.status(400).json({ success: false, message: `Không thể xóa: đã có vé đặt cho các ghế ${showtime.bookedSeats.join(', ')}` });
    await showtime.deleteOne();
    return res.json({ success: true, message: 'Xóa suất chiếu thành công', data: showtime });
  } catch (error) { return next(error); }
};
