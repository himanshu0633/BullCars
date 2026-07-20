const Dispute = require('../models/dispute.model');

function findByAnyId(id) {
  return Dispute.findOne({ $or: [{ _id: id }, { ticketId: id }, { disputeId: id }] });
}

function list(filter = {}) {
  return Dispute.find(filter).populate('bookingId journeyId ownerId customerId vehicleId raisedBy raisedAgainst').sort({ createdAt: -1 });
}

module.exports = { findByAnyId, list };
