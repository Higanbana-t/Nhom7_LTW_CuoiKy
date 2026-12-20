import mongoose from "mongoose";
import Booking from "../models/Booking.js";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const parseDateFilter = (value, endOfDay = false) => {
  if (typeof value !== "string" || !DATE_REGEX.test(value.trim())) {
    return null;
  }
  const trimmed = value.trim();
  const [year, month, day] = trimmed.split("-").map(Number);
  const suffix = endOfDay ? "23:59:59.999+07:00" : "00:00:00.000+07:00";
  const parsed = new Date(`${trimmed}T${suffix}`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  const vnCheck = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
  if (
    vnCheck.getUTCFullYear() !== year ||
    vnCheck.getUTCMonth() + 1 !== month ||
    vnCheck.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed;
};

const buildDateMatch = (from, to) => {
  const match = {};
  let fromDate = null;
  let toDate = null;

  if (from !== undefined && from !== "") {
    fromDate = parseDateFilter(from, false);
    if (!fromDate) {
      return { error: "Ngày bắt đầu (from) không hợp lệ, yêu cầu định dạng YYYY-MM-DD" };
    }
  }

  if (to !== undefined && to !== "") {
    toDate = parseDateFilter(to, true);
    if (!toDate) {
      return { error: "Ngày kết thúc (to) không hợp lệ, yêu cầu định dạng YYYY-MM-DD" };
    }
  }

  if (fromDate && toDate && fromDate > toDate) {
    return { error: "Từ ngày không được lớn hơn đến ngày" };
  }

  if (fromDate || toDate) {
    match.createdAt = {};
    if (fromDate) match.createdAt.$gte = fromDate;
    if (toDate) match.createdAt.$lte = toDate;
  }

  return { match };
};

export const getRevenueStats = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const { match: dateMatch, error: dateError } = buildDateMatch(from, to);
    if (dateError) {
      return res.status(400).json({
        success: false,
        message: dateError,
      });
    }
    const confirmedMatch = { ...dateMatch, status: "confirmed" };

    const [[facetResult], [statusCounts]] = await Promise.all([
      Booking.aggregate([
        { $match: confirmedMatch },
        {
          $facet: {
            byMovie: [
              {
                $lookup: {
                  from: "showtimes",
                  localField: "showtimeId",
                  foreignField: "_id",
                  as: "st",
                },
              },
              { $unwind: "$st" },
              {
                $lookup: {
                  from: "movies",
                  localField: "st.movieId",
                  foreignField: "_id",
                  as: "mv",
                },
              },
              { $unwind: "$mv" },
              {
                $group: {
                  _id: "$mv._id",
                  movieTitle: { $first: "$mv.title" },
                  revenue: { $sum: "$totalPrice" },
                  ticketsSold: { $sum: { $size: "$seats" } },
                  bookingCount: { $sum: 1 },
                },
              },
              { $sort: { revenue: -1 } },
            ],
            byDate: [
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: "%Y-%m-%d",
                      date: "$createdAt",
                      timezone: "+07:00",
                    },
                  },
                  revenue: { $sum: "$totalPrice" },
                  ticketsSold: { $sum: { $size: "$seats" } },
                  bookingCount: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
            ],
            kpi: [
              {
                $group: {
                  _id: null,
                  totalRevenue: { $sum: "$totalPrice" },
                  ticketsSold: { $sum: { $size: "$seats" } },
                  confirmedBookings: { $sum: 1 },
                },
              },
            ],
          },
        },
      ]),
      Booking.aggregate([
        { $match: dateMatch },
        {
          $group: {
            _id: null,
            cancelledBookings: {
              $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const kpiRaw = facetResult?.kpi?.[0] || {
      totalRevenue: 0,
      ticketsSold: 0,
      confirmedBookings: 0,
    };

    return res.status(200).json({
      success: true,
      data: {
        kpi: {
          totalRevenue: kpiRaw.totalRevenue,
          ticketsSold: kpiRaw.ticketsSold,
          confirmedBookings: kpiRaw.confirmedBookings,
          cancelledBookings: statusCounts?.cancelledBookings || 0,
        },
        byMovie: facetResult?.byMovie || [],
        byDate: facetResult?.byDate || [],
      },
    });
  } catch (err) {
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({
        success: false,
        message: "Tham số lọc không hợp lệ",
      });
    }
    return next(err);
  }
};