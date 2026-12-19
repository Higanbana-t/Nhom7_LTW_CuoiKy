import mongoose from 'mongoose';
import Movie from '../models/Movie.js';
import Showtime from '../models/Showtime.js';
import '../models/Room.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const getMovieDetail = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID phim không hợp lệ',
      });
    }

    const movie = await Movie.findById(id);

    if (!movie) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy phim',
      });
    }

    const showtimes = await Showtime.find({
      movieId: movie._id,
      startTime: { $gte: new Date() },
    })
      .populate('roomId', 'name rows cols vipRows normalPrice vipPrice')
      .sort({ startTime: 1 });

    return res.status(200).json({
      success: true,
      data: {
        movie,
        showtimes,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getShowtimes = async (req, res, next) => {
  try {
    const { movieId, roomId, date } = req.query;
    const filter = {};

    if (movieId) {
      if (!mongoose.isValidObjectId(movieId)) {
        return res.status(400).json({
          success: false,
          message: 'movieId không hợp lệ',
        });
      }
      filter.movieId = movieId;
    }

    if (roomId) {
      if (!mongoose.isValidObjectId(roomId)) {
        return res.status(400).json({
          success: false,
          message: 'roomId không hợp lệ',
        });
      }
      filter.roomId = roomId;
    }

    const now = new Date();

    if (date) {
      if (typeof date !== 'string' || !DATE_REGEX.test(date)) {
        return res.status(400).json({
          success: false,
          message: 'Định dạng ngày không hợp lệ (yêu cầu YYYY-MM-DD)',
        });
      }

      const dayStart = new Date(`${date}T00:00:00.000+07:00`);
      const dayEnd = new Date(`${date}T23:59:59.999+07:00`);

      if (Number.isNaN(dayStart.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Ngày lọc không hợp lệ',
        });
      }

      const effectiveStart = dayStart > now ? dayStart : now;
      filter.startTime = { $gte: effectiveStart, $lte: dayEnd };
    } else {
      filter.startTime = { $gte: now };
    }

    const showtimes = await Showtime.find(filter)
      .populate('roomId', 'name rows cols vipRows normalPrice vipPrice')
      .sort({ startTime: 1 });

    return res.status(200).json({
      success: true,
      data: showtimes,
    });
  } catch (error) {
    return next(error);
  }
};

export const getShowtimeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID suất chiếu không hợp lệ',
      });
    }

    const showtime = await Showtime.findById(id)
      .populate('movieId')
      .populate('roomId');

    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy suất chiếu',
      });
    }

    return res.status(200).json({
      success: true,
      data: showtime,
    });
  } catch (error) {
    return next(error);
  }
};

export const getShowtimeSeats = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID suất chiếu không hợp lệ',
      });
    }

    const showtime = await Showtime.findById(id).select('_id bookedSeats');

    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy suất chiếu',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        showtimeId: showtime._id,
        bookedSeats: showtime.bookedSeats,
      },
    });
  } catch (error) {
    return next(error);
  }
};