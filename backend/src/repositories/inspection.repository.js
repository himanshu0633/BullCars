const Inspection = require('../models/inspection.model');

function findById(id) {
  return Inspection.findById(id);
}

function list(filter = {}) {
  return Inspection.find(filter).populate('journeyId bookingId vehicleId ownerId customerId performedBy').sort({ createdAt: -1 });
}

module.exports = { findById, list };
