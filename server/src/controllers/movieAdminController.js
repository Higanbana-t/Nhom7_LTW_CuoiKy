import { z } from 'zod';
import mongoose from 'mongoose';
import Movie from '../models/Movie.js';
import Showtime from '../models/Showtime.js';

const movieSchema = z.object({
  title: z.string().trim().min(1, 'Vui lòng nhập tên phim'),
  description: z.string().trim().min(1, 'Vui lòng nhập mô tả phim'),
  director: z.string().trim().min(1, 'Vui lòng nhập tên đạo diễn'),
  cast: z.array(z.string().trim().min(1)).min(1, 'Vui lòng nhập ít nhất một diễn viên'),
  genres: z.array(z.string().trim()).default([]),
  duration: z.coerce.number().finite().positive('Thời lượng phải lớn hơn 0'),
  releaseDate: z.coerce.date(),
  status: z.enum(['now_showing', 'coming_soon']).default('now_showing'),
  posterUrl: z.string().trim().url('Đường dẫn poster không hợp lệ'),
  trailerUrl: z.union([z.literal(''), z.string().url('Đường dẫn trailer không hợp lệ')]).default(''),
  rating: z.coerce.number().min(0).max(10).default(8),
});

const slugify = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'phim';

const uniqueSlug = async (title, excludeId) => {
  const base = slugify(title);
  let slug = base;
  let suffix = 1;
  while (await Movie.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) slug = `${base}-${suffix++}`;
  return slug;
};

const respondValidation = (res, error) => res.status(400).json({ success: false, message: 'Dữ liệu phim không hợp lệ', errors: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })) });

export const createMovie = async (req, res, next) => {
  try {
    const parsed = movieSchema.safeParse(req.body);
    if (!parsed.success) return respondValidation(res, parsed.error);
    const movie = await Movie.create({ ...parsed.data, slug: await uniqueSlug(parsed.data.title) });
    return res.status(201).json({ success: true, message: 'Thêm phim thành công', data: movie });
  } catch (error) { return next(error); }
};

export const updateMovie = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'ID phim không hợp lệ' });
    const parsed = movieSchema.partial().safeParse(req.body);
    if (!parsed.success) return respondValidation(res, parsed.error);
    const update = { ...parsed.data };
    if (update.title) update.slug = await uniqueSlug(update.title, req.params.id);
    const movie = await Movie.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!movie) return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });
    return res.json({ success: true, message: 'Cập nhật phim thành công', data: movie });
  } catch (error) { return next(error); }
};

export const deleteMovie = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'ID phim không hợp lệ' });
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });
    if (await Showtime.exists({ movieId: movie._id })) return res.status(409).json({ success: false, message: 'Không thể xóa phim đang có suất chiếu' });
    await movie.deleteOne();
    return res.json({ success: true, message: 'Xóa phim thành công', data: movie });
  } catch (error) { return next(error); }
};
