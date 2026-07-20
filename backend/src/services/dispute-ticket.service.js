const Dispute = require('../models/dispute.model');
const JourneyLocation = require('../models/journey-location.model');
const makeId = require('../utils/id');

async function nextTicketId() {
  const year = new Date().getFullYear();
  const count = await Dispute.countDocuments({
    ticketId: { $regex: `^TKT-SD-${year}-` }
  });
  return `TKT-SD-${year}-${String(count + 1).padStart(6, '0')}`;
}

async function createTicket({
  journey,
  bookingId,
  ownerId,
  customerId,
  vehicleId,
  raisedBy,
  raisedAgainst,
  reason,
  description,
  images = [],
  videos = [],
  timeline = []
}) {
  const locationHistory = journey?._id ? await JourneyLocation.find({ journeyId: journey._id }).sort({ recordedAt: 1 }).lean() : [];
  return Dispute.create({
    disputeId: makeId('DSP'),
    ticketId: await nextTicketId(),
    bookingId: bookingId || journey?.bookingId,
    journeyId: journey?._id,
    ownerId: ownerId || journey?.ownerId,
    customerId: customerId || journey?.customerId,
    vehicleId: vehicleId || journey?.vehicleId,
    raisedBy,
    againstUser: raisedAgainst,
    raisedAgainst,
    reason,
    description,
    images,
    videos,
    proofImages: images,
    proofVideos: videos,
    locationHistory,
    timeline: [
      ...timeline,
      { action: 'ticket_created', reason, by: raisedBy, at: new Date(), description }
    ],
    status: 'open'
  });
}

module.exports = { createTicket, nextTicketId };
