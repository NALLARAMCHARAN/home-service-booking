
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Service = require("../models/Service");
const User = require("../models/User");

// Customer: create a booking
const createBooking = async (req, res) => {
  try {
    const { service, date, address, notes } = req.body;

    if (!service || !date || !address?.trim()) {
      return res.status(400).json({
        message: "Service, date and address are required"
      });
    }

    if (!mongoose.isValidObjectId(service)) {
      return res.status(400).json({ message: "Invalid service ID" });
    }

    const bookingDate = new Date(date);

    if (
      Number.isNaN(bookingDate.getTime()) ||
      bookingDate <= new Date()
    ) {
      return res.status(400).json({
        message: "Booking date must be in the future"
      });
    }

    const selectedService = await Service.findOne({
      _id: service,
      active: true
    });

    if (!selectedService) {
      return res.status(404).json({
        message: "Active service not found"
      });
    }

    const booking = await Booking.create({
      customer: req.user.id,
      service,
      date: bookingDate,
      address: address.trim(),
      notes: typeof notes === "string" ? notes.trim() : ""
    });

    const result = await Booking.findById(booking._id)
      .populate("service", "name category price")
      .populate("customer", "name email phone");

    res.status(201).json({
      message: "Booking created successfully",
      booking: result
    });
  } catch (error) {
    console.error("Create booking error:", error.message);
    res.status(500).json({ message: "Failed to create booking" });
  }
};

// Customer: view own bookings
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      customer: req.user.id
    })
      .populate("service", "name category price")
      .populate("provider", "name phone")
      .sort({ createdAt: -1 });

    res.json({ count: bookings.length, bookings });
  } catch (error) {
    console.error("Get customer bookings error:", error.message);
    res.status(500).json({ message: "Failed to fetch bookings" });
  }
};

// Customer, assigned provider or admin: view one booking
const getBookingById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }

    const booking = await Booking.findById(req.params.id)
      .populate("service", "name category price")
      .populate("customer", "name email phone")
      .populate("provider", "name email phone");

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const customerId = booking.customer._id.toString();
    const providerId = booking.provider?._id.toString();

    const allowed =
      req.user.role === "admin" ||
      customerId === req.user.id ||
      providerId === req.user.id;

    if (!allowed) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json({ booking });
  } catch (error) {
    console.error("Get booking error:", error.message);
    res.status(500).json({ message: "Failed to fetch booking" });
  }
};

// Customer: cancel own booking
const cancelBooking = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (
      req.user.role !== "admin" &&
      booking.customer.toString() !== req.user.id
    ) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (!["Pending", "Accepted"].includes(booking.status)) {
      return res.status(400).json({
        message: "Only pending or accepted bookings can be cancelled"
      });
    }

    booking.status = "Cancelled";
    await booking.save();

    res.json({
      message: "Booking cancelled successfully",
      booking
    });
  } catch (error) {
    console.error("Cancel booking error:", error.message);
    res.status(500).json({ message: "Failed to cancel booking" });
  }
};

// Provider: view bookings assigned to them
const getProviderBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      provider: req.user.id
    })
      .populate("service", "name category price")
      .populate("customer", "name phone")
      .sort({ date: 1 });

    res.json({ count: bookings.length, bookings });
  } catch (error) {
    console.error("Get provider bookings error:", error.message);
    res.status(500).json({ message: "Failed to fetch provider bookings" });
  }
};

// Provider/admin: update booking status
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "Accepted",
      "Rejected",
      "In Progress",
      "Completed",
      "Cancelled"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid booking status" });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (req.user.role === "provider") {
      if (booking.provider?.toString() !== req.user.id) {
        return res.status(403).json({
          message: "This booking is not assigned to you"
        });
      }

      const transitions = {
        Pending: ["Accepted", "Rejected"],
        Accepted: ["In Progress", "Cancelled"],
        "In Progress": ["Completed"]
      };

      if (!(transitions[booking.status] || []).includes(status)) {
        return res.status(400).json({
          message: `Cannot change booking from ${booking.status} to ${status}`
        });
      }
    }

    booking.status = status;
    await booking.save();

    res.json({
      message: "Booking status updated successfully",
      booking
    });
  } catch (error) {
    console.error("Update booking status error:", error.message);
    res.status(500).json({ message: "Failed to update booking status" });
  }
};

// Admin: view all bookings
const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("service", "name category price")
      .populate("customer", "name email phone")
      .populate("provider", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ count: bookings.length, bookings });
  } catch (error) {
    console.error("Get all bookings error:", error.message);
    res.status(500).json({ message: "Failed to fetch bookings" });
  }
};

// Admin: assign a provider to a booking
const assignProvider = async (req, res) => {
  try {
    const { providerId } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }

    if (!mongoose.isValidObjectId(providerId)) {
      return res.status(400).json({ message: "Invalid provider ID" });
    }

    const [booking, provider] = await Promise.all([
      Booking.findById(req.params.id),
      User.findOne({ _id: providerId, role: "provider" })
    ]);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (!provider) {
      return res.status(404).json({
        message: "Provider account not found"
      });
    }

    if (["Cancelled", "Rejected", "Completed"].includes(booking.status)) {
      return res.status(400).json({
        message: "Cannot assign a provider to this booking"
      });
    }

    booking.provider = provider._id;
    booking.status = "Pending";
    await booking.save();

    const result = await Booking.findById(booking._id)
      .populate("provider", "name email phone")
      .populate("customer", "name email")
      .populate("service", "name category price");

    res.json({
      message: "Provider assigned successfully",
      booking: result
    });
  } catch (error) {
    console.error("Assign provider error:", error.message);
    res.status(500).json({ message: "Failed to assign provider" });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getProviderBookings,
  updateBookingStatus,
  getAllBookings,
  assignProvider
};