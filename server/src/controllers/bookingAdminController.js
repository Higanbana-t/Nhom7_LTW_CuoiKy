import Booking from "../models/Booking.js";

const ALLOWED_STATUSES = new Set(["confirmed", "cancelled"]);

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getAllBookingsAdmin = async (req, res, next) => {
  try {
    const code = typeof req.query?.code === "string" ? req.query.code.trim() : "";
    const status =
      typeof req.query?.status === "string" ? req.query.status.trim() : "";
    const page = Math.max(1, Number.parseInt(req.query?.page ?? "1", 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query?.limit ?? "10", 10) || 10)
    );

    const filter = {};
    if (code) {
      filter.bookingCode = { $regex: escapeRegex(code), $options: "i" };
    }
    if (status && ALLOWED_STATUSES.has(status)) {
      filter.status = status;
    }

    const skip = (page - 1) * limit;

    const [items, totalItems] = await Promise.all([
      Booking.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("userId", "name email role")
        .populate({
          path: "showtimeId",
          select: "startTime endTime movieId roomId",
          populate: [
            { path: "movieId", select: "title posterUrl duration" },
            { path: "roomId", select: "name" },
          ],
        }),
      Booking.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return res.status(200).json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
      },
    });
  } catch (err) {
    return next(err);
  }
};