const mongoose = require('mongoose');

const rideSharePostSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true, index: true },
    stops: [
      {
        name: { type: String, required: true },
        fareFromPrevious: { type: Number, default: 0 },
        fareFromStart: { type: Number, default: 0 },
        order: { type: Number, required: true }
      }
    ],
    seatsAvailable: { type: Number, required: true, min: 0 },
    totalSeats: { type: Number, required: true },
    bookingMode: { type: String, enum: ['manual_approval', 'auto_confirm'], default: 'auto_confirm' },
    status: { type: String, enum: ['pending', 'started', 'completed', 'cancelled'], default: 'pending' },
    startTime: { type: Date, required: true },
    amenities: { type: [String], default: [] }, // AC, music, pet_allowed, smoking_allowed, luggage, etc.
    verificationCriteria: {
      minVerifiedUsers: { type: Number, default: 0 },
      maxUnverifiedUsers: { type: Number, default: 99 }
    },
    driverDetails: {
      name: { type: String, required: true },
      mobile: { type: String, required: true },
      isSelf: { type: Boolean, default: true }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('RideSharePost', rideSharePostSchema);
