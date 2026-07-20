const mongoose = require('mongoose');

const damageSchema = new mongoose.Schema(
  {
    damageId: { type: String, unique: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    journeyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true, index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: { type: String, enum: ['minor', 'medium', 'major', 'total_loss'], required: true },
    title: { type: String, required: true },
    description: String,
    estimatedCost: { type: Number, default: 0 },
    finalCost: { type: Number, default: 0 },
    images: { type: [String], default: [] },
    videos: { type: [String], default: [] },
    customerApprovalStatus: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    adminApprovalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    disputeStatus: { type: String, enum: ['none', 'open', 'resolved'], default: 'none' },
    status: { type: String, enum: ['open', 'under_review', 'approved', 'rejected', 'closed'], default: 'open' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Damage', damageSchema);
