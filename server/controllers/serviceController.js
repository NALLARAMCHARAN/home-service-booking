
const Service = require("../models/Service");

// Get all active services
const getServices = async (req, res) => {
  try {
    const services = await Service.find({ active: true });

    res.status(200).json({
      count: services.length,
      services
    });
  } catch (error) {
    console.error("Get services error:", error.message);
    res.status(500).json({
      message: "Failed to fetch services"
    });
  }
};

// Get a single service by ID
const getServiceById = async (req, res) => {
  try {
    const service = await Service.findOne({
      _id: req.params.id,
      active: true
    });

    if (!service) {
      return res.status(404).json({
        message: "Service not found"
      });
    }

    res.status(200).json({ service });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid service ID"
      });
    }

    console.error("Get service error:", error.message);
    res.status(500).json({
      message: "Failed to fetch service"
    });
  }
};

// Add a new service (admin only)
const createService = async (req, res) => {
  try {
    const { name, description, category, price } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      price === undefined ||
      price === null ||
      price === ""
    ) {
      return res.status(400).json({
        message: "Name, description, category and price are required"
      });
    }

    const validCategories = [
      "Electrician",
      "Plumber",
      "AC Repair",
      "Cleaning",
      "Appliance Repair"
    ];

    const numericPrice = Number(price);

    if (
      !validCategories.includes(category.trim()) ||
      !Number.isFinite(numericPrice) ||
      numericPrice < 0
    ) {
      return res.status(400).json({
        message: "Invalid category or price"
      });
    }

    const service = await Service.create({
      name: name.trim(),
      description: description.trim(),
      category: category.trim(),
      price: numericPrice
    });

    res.status(201).json({
      message: "Service created successfully",
      service
    });
  } catch (error) {
    console.error("Create service error:", error.message);
    res.status(500).json({
      message: "Failed to create service"
    });
  }
};

// Update a service (admin only)
const updateService = async (req, res) => {
  try {
    const { name, description, category, price, active } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "Invalid service name" });
      }
      updates.name = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({ message: "Invalid description" });
      }
      updates.description = description.trim();
    }

    if (category !== undefined) {
      const validCategories = [
        "Electrician",
        "Plumber",
        "AC Repair",
        "Cleaning",
        "Appliance Repair"
      ];

      if (!validCategories.includes(category)) {
        return res.status(400).json({ message: "Invalid category" });
      }
      updates.category = category;
    }

    if (price !== undefined) {
      if (
        price === "" ||
        price === null ||
        !Number.isFinite(Number(price)) ||
        Number(price) < 0
      ) {
        return res.status(400).json({ message: "Invalid price" });
      }
      updates.price = Number(price);
    }

    if (active !== undefined) {
      if (typeof active !== "boolean") {
        return res.status(400).json({ message: "Invalid active value" });
      }
      updates.active = active;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "Provide at least one field to update"
      });
    }

    const service = await Service.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!service) {
      return res.status(404).json({
        message: "Service not found"
      });
    }

    res.status(200).json({
      message: "Service updated successfully",
      service
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid service ID"
      });
    }

    console.error("Update service error:", error.message);
    res.status(500).json({
      message: "Failed to update service"
    });
  }
};

// Delete a service (admin only)
const deleteService = async (req, res) => {
  try {
    // Soft delete: hide the service instead of permanently removing it
    const service = await Service.findByIdAndUpdate(
      req.params.id,
      { active: false },
      { new: true }
    );

    if (!service) {
      return res.status(404).json({
        message: "Service not found"
      });
    }

    res.status(200).json({
      message: "Service deactivated successfully"
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid service ID"
      });
    }

    console.error("Delete service error:", error.message);
    res.status(500).json({
      message: "Failed to deactivate service"
    });
  }
};

module.exports = {
  getServices,
  getServiceById,
  createService,
  updateService,
  deleteService
};