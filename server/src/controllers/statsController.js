import mongoose from "mongoose";
import Booking from "../models/Booking.js";

const buildDateMatch = (from, to) => {
  const match = {};
  if (from || to) {
    match.createdAt = {};
    if (from) match.createdAt.$gte = new Date(`${from}T00:00:00.000+07:00`);
    if (to) match.createdAt.$lte = new Date(`${to}T23:59:59.999+07:00`);
  }
  return match;
};

export const getRevenueStats = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const dateMatch = buildDateMatch(from, to);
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
      kpi: {
        totalRevenue: kpiRaw.totalRevenue,
        ticketsSold: kpiRaw.ticketsSold,
        confirmedBookings: kpiRaw.confirmedBookings,
        cancelledBookings: statusCounts?.cancelledBookings || 0,
      },
      byMovie: facetResult?.byMovie || [],
      byDate: facetResult?.byDate || [],
    });
  } catch (err) {
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ message: "Tham số lọc không hợp lệ" });
    }
    return next(err);
  }
};