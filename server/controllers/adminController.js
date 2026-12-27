
const mongoose = require("mongoose");
const User = require("../models/User");
const Service = require("../models/Service");
const Booking = require("../models/Booking");
const Review = require("../models/Review");

// Admin dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalCustomers,
      totalProviders,
      totalServices,
      activeServices,
      totalBookings,
      totalReviews,
      bookingStatuses,
      ratingStats
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "customer" }),
      User.countDocuments({ role: "provider" }),
      Service.countDocuments(),
      Service.countDocuments({ active: true }),
      Booking.countDocuments(),
      Review.countDocuments(),
      Booking.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ]),
      Review.aggregate([
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" }
          }
        }
      ])
    ]);

    const statusCounts = {};
    bookingStatuses.forEach((item) => {
      statusCounts[item._id] = item.count;
    });

    res.json({
      users: {
        total: totalUsers,
        customers: totalCustomers,
        providers: totalProviders
      },
      services: {
        total: totalServices,
        active: activeServices
      },
      bookings: {
        total: totalBookings,
        byStatus: statusCounts
      },
      reviews: {
        total: totalReviews,
        averageRating: ratingStats.length
          ? Number(ratingStats[0].averageRating.toFixed(1))
          : 0
      }
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);
    res.status(500).json({ message: "Failed to load dashboard" });
  }
};

// Admin: list users without exposing password hashes
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({ count: users.length, users });
  } catch (error) {
    console.error("Get users error:", error.message);
    res.status(500).json({ message: "Failed to fetch users" });
  }
};

// Admin: assign customer/provider role
const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (!["customer", "provider"].includes(role)) {
      return res.status(400).json({
        message: "Role must be customer or provider"
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "admin") {
      return res.status(400).json({
        message: "Admin roles cannot be changed through this endpoint"
      });
    }

    user.role = role;
    await user.save();

    res.json({
      message: "User role updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Update user role error:", error.message);
    res.status(500).json({ message: "Failed to update user role" });
  }
};

module.exports = {
  getDashboardStats,
  getAllUsers,
  updateUserRole
};