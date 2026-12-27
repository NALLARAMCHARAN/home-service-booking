
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Booking = require("../models/Booking");

// Customer: review a completed booking
const createReview = async (req, res) => {
  try {
    const { booking: bookingId, rating, comment } = req.body;

    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({ message: "Valid booking ID is required" });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        message: "Rating must be an integer from 1 to 5"
      });
    }

    if (comment !== undefined && typeof comment !== "string") {
      return res.status(400).json({ message: "Invalid comment" });
    }

    if (comment && comment.trim().length > 500) {
      return res.status(400).json({
        message: "Comment cannot exceed 500 characters"
      });
    }

    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.customer.toString() !== req.user.id) {
      return res.status(403).json({
        message: "You can only review your own bookings"
      });
    }

    if (booking.status !== "Completed" || !booking.provider) {
      return res.status(400).json({
        message: "Only completed bookings with an assigned provider can be reviewed"
      });
    }

    const review = await Review.create({
      customer: req.user.id,
      provider: booking.provider,
      booking: booking._id,
      rating,
      comment: comment ? comment.trim() : ""
    });

    res.status(201).json({
      message: "Review submitted successfully",
      review
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This booking has already been reviewed"
      });
    }

    console.error("Create review error:", error.message);
    res.status(500).json({ message: "Failed to submit review" });
  }
};

// Public: view reviews for a service
const getServiceReviews = async (req, res) => {
  try {
    const { serviceId } = req.params;

    if (!mongoose.isValidObjectId(serviceId)) {
      return res.status(400).json({ message: "Invalid service ID" });
    }

    const bookings = await Booking.find({ service: serviceId }).select("_id");
    const bookingIds = bookings.map((booking) => booking._id);

    const reviews = await Review.find({ booking: { $in: bookingIds } })
      .populate("customer", "name")
      .populate("provider", "name")
      .sort({ createdAt: -1 });

    const averageRating = reviews.length
      ? Number(
          (
            reviews.reduce((sum, review) => sum + review.rating, 0) /
            reviews.length
          ).toFixed(1)
        )
      : 0;

    res.json({
      count: reviews.length,
      averageRating,
      reviews
    });
  } catch (error) {
    console.error("Get reviews error:", error.message);
    res.status(500).json({ message: "Failed to fetch reviews" });
  }
};

// Customer: view reviews they submitted
const getMyReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ customer: req.user.id })
      .populate("provider", "name")
      .populate("booking", "date status")
      .sort({ createdAt: -1 });

    res.json({ count: reviews.length, reviews });
  } catch (error) {
    console.error("Get my reviews error:", error.message);
    res.status(500).json({ message: "Failed to fetch your reviews" });
  }
};

module.exports = {
  createReview,
  getServiceReviews,
  getMyReviews
};