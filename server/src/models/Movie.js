import mongoose from 'mongoose';

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tên phim'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Slug phim là bắt buộc'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Vui lòng nhập mô tả phim'],
      trim: true,
    },
    director: {
      type: String,
      required: [true, 'Vui lòng nhập tên đạo diễn'],
      trim: true,
    },
    cast: {
      type: [{ type: String, trim: true }],
      required: [true, 'Vui lòng nhập danh sách diễn viên'],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) &&
          arr.length > 0 &&
          arr.every((actor) => typeof actor === 'string' && actor.trim().length > 0),
        message: 'Vui lòng nhập ít nhất một diễn viên hợp lệ',
      },
    },
    genres: {
      type: [String],
      default: [],
    },
    duration: {
      type: Number,
      required: [true, 'Vui lòng nhập thời lượng phim (phút)'],
      min: [1, 'Thời lượng phải lớn hơn 0'],
    },
    releaseDate: {
      type: Date,
      required: [true, 'Vui lòng nhập ngày khởi chiếu'],
    },
    status: {
      type: String,
      enum: ['now_showing', 'coming_soon'],
      default: 'now_showing',
    },
    posterUrl: {
      type: String,
      required: [true, 'Vui lòng nhập đường dẫn poster'],
      trim: true,
    },
    trailerUrl: {
      type: String,
      default: '',
      trim: true,
    },
    rating: {
      type: Number,
      default: 8.0,
      min: 0,
      max: 10,
    },
  },
  {
    timestamps: true,
  }
);

const Movie = mongoose.model('Movie', movieSchema);

export default Movie;