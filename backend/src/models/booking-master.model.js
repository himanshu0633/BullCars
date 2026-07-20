const mongoose = require('mongoose');

const bookingMasterSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
    bookingNumber: { type: String, required: true, unique: true },
    moduleType: { type: String, enum: ['self_drive', 'ride_share', 'cab', 'transport'], required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cityId: String,
    status: {
      type: String,
      enum: ['pending', 'waiting_approval', 'confirmed', 'running', 'completed', 'cancelled', 'rejected', 'disputed'],
      default: 'pending',
      index: true
    },
    dates: {
      createdAt: { type: Date, default: Date.now },
      confirmedAt: Date,
      startedAt: Date,
      completedAt: Date,
      cancelledAt: Date
    },
    pricing: {
      baseAmount: { type: Number, default: 0 },
      extraCharges: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      couponCode: String,
      referralBenefit: { type: Number, default: 0 },
      finalAmount: { type: Number, default: 0 }
    },
    ratings: {
      customerRating: Number,
      ownerRating: Number
    },
    recommendationFlags: {
      frequentCustomer: { type: Boolean, default: false },
      lateReturn: { type: Boolean, default: false },
      highValueCustomer: { type: Boolean, default: false },
      vipOwner: { type: Boolean, default: false },
      topVehicle: { type: Boolean, default: false }
    },
    timeline: [{
      status: String,
      changedBy: { type: String, enum: ['customer', 'owner', 'admin', 'system'] },
      reason: String,
      timestamp: { type: Date, default: Date.now }
    }],
    statusLogs: [{
      status: String,
      changedBy: String,
      reason: String,
      timestamp: { type: Date, default: Date.now },
      device: String,
      ip: String
    }],
    documents: {
      agreementUrl: String,
      inspectionImages: { type: [String], default: [] },
      damageImages: { type: [String], default: [] },
      videos: { type: [String], default: [] },
      customerUploads: { type: [String], default: [] },
      ownerUploads: { type: [String], default: [] }
    },
    analytics: {
      durationMinutes: Number,
      distanceKm: Number,
      rating: Number,
      cancellationReason: String
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('BookingMaster', bookingMasterSchema);
