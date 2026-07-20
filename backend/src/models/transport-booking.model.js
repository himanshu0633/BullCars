const mongoose = require('mongoose');

const transportBookingSchema = new mongoose.Schema(
  {
    bookingMasterId: { type: mongoose.Schema.Types.ObjectId, ref: 'BookingMaster', required: true, index: true },
    vehicleType: { type: String, required: true },
    loadType: { type: String, required: true },
    weight: { type: Number, default: 0 },
    pickup: { type: String, required: true },
    drop: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('TransportBooking', transportBookingSchema);
