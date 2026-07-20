const Journey = require('../models/journey.model');

function findById(id) {
  return Journey.findById(id);
}

function findActiveByBooking(bookingId) {
  return Journey.findOne({ bookingId, status: { $nin: ['closed'] } });
}

function list(filter = {}) {
  return Journey.find(filter).populate('bookingId customerId ownerId vehicleId').sort({ createdAt: -1 });
}

module.exports = { findById, findActiveByBooking, list };
