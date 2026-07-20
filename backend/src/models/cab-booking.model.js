const mongoose = require('mongoose');

const cabBookingSchema = new mongoose.Schema(
  {
    bookingMasterId: { type: mongoose.Schema.Types.ObjectId, ref: 'BookingMaster', required: true, index: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    pickup: { type: String, required: true },
    drop: { type: String, required: true },
    estimatedFare: { type: Number, default: 0 },
    otp: { type: String, default: '' },
    waitingTimeMinutes: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('CabBooking', cabBookingSchema);
