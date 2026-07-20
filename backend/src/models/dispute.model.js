const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema(
  {
    disputeId: { type: String, unique: true, index: true },
    ticketId: { type: String, unique: true, sparse: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    journeyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey' },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    againstUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    raisedAgainst: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: {
      type: String,
      enum: [
        'damage',
        'refund',
        'payment',
        'late_return',
        'behaviour',
        'fake_review',
        'vehicle_condition',
        'agreement_issue',
        'owner_start_missing',
        'customer_start_missing',
        'owner_end_missing',
        'customer_end_missing',
        'inspection_rejected',
        'false_damage',
        'fuel_mismatch',
        'km_mismatch',
        'condition_mismatch'
      ],
      required: true
    },
    description: String,
    images: { type: [String], default: [] },
    videos: { type: [String], default: [] },
    proofImages: { type: [String], default: [] },
    proofVideos: { type: [String], default: [] },
    locationHistory: { type: [Object], default: [] },
    timeline: { type: [Object], default: [] },
    ownerStatement: String,
    customerStatement: String,
    chatHistory: { type: [Object], default: [] },
    status: { type: String, enum: ['open', 'waiting_owner_reply', 'waiting_customer_reply', 'admin_review', 'under_review', 'resolved', 'rejected', 'closed'], default: 'open' },
    adminDecision: String,
    resolutionNotes: String
  },
  { timestamps: true }
);

module.exports = mongoose.model('Dispute', disputeSchema);
