export type UserRole = 'user' | 'admin';

export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export type MovieStatus = 'now_showing' | 'coming_soon';

export interface IMovie {
  _id: string;
  title: string;
  slug: string;
  description: string;
  director: string;
  cast: string[];
  genres: string[];
  duration: number;
  releaseDate: string;
  status: MovieStatus;
  posterUrl: string;
  trailerUrl: string;
  rating: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface IRoom {
  _id: string;
  name: string;
  rows: number;
  cols: number;
  vipRows: string[];
  normalPrice: number;
  vipPrice: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface IShowtime {
  _id: string;
  movieId: string | IMovie;
  roomId: string | IRoom;
  startTime: string;
  endTime: string;
  bookedSeats: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type SeatType = 'normal' | 'vip';

export interface ISeatSelection {
  code: string;
  type: SeatType;
  price: number;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface IBooking {
  _id: string;
  bookingCode: string;
  userId: string | IUser;
  showtimeId: string | IShowtime;
  seats: ISeatSelection[];
  couponCode?: string | null;
  discountAmount: number;
  totalPrice: number;
  status: BookingStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICoupon {
  _id?: string;
  code: string;
  discountPercent: number;
  maxDiscount: number;
  expiresAt: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICouponValidationResult {
  code: string;
  discountPercent: number;
  discountAmount: number;
  totalPrice: number;
}

export interface IPaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface IAuthResponseData {
  token: string;
  user: IUser;
}