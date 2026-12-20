import Movie from '../models/Movie.js';
import Showtime from '../models/Showtime.js';

export const getMovies = async (req, res, next) => {
  try {
    // TODO (TV1): lọc $regex, $in, status, ngày chiếu, phân trang server
    const {
      q = '',
      genre = '',
      status = '',
      date = '',
      page = 1,
      limit = 8,
    } = req.query;

    const filter = {};
    if (typeof q === 'string' && q.trim()) {
    const escapedQ = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.title = { $regex: escapedQ, $options: 'i' };
    }
    if (typeof genre === 'string' && genre.trim()) {
      const genreList = genre.split(',').map((g) => g.trim()).filter(Boolean);
      if (genreList.length > 0) {
        filter.genres = { $in: genreList };
      }
    }
    if (status === 'now_showing' || status === 'coming_soon') {
      filter.status = status;
    }
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      const startOfDay = new Date(`${date.trim()}T00:00:00.000+07:00`);
      const endOfDay = new Date(`${date.trim()}T23:59:59.999+07:00`);

      const movieIds = await Showtime.distinct('movieId', {
        startTime: { $gte: startOfDay, $lte: endOfDay },
      });

      filter._id = { $in: movieIds };
    }
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 8));
    const skip = (pageNum - 1) * limitNum;

    const [movies, totalItems] = await Promise.all([
      Movie.find(filter)
        .sort({ releaseDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Movie.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / limitNum));

    return res.status(200).json({
      success: true,
      data: movies,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalItems,
        totalPages,
      },
    });
    
  } catch (error) {
    return next(error);
  }
};
