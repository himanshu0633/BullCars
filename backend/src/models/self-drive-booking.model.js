const mongoose = require('mongoose');

const selfDriveBookingSchema = new mongoose.Schema(
  {
    bookingMasterId: { type: mongoose.Schema.Types.ObjectId, ref: 'BookingMaster', required: true, index: true },
    pickupDate: { type: Date, required: true },
    returnDate: { type: Date, required: true },
    deposit: { type: Number, default: 0 },
    includedKm: { type: Number, default: 0 },
    extraKmCharge: { type: Number, default: 0 },
    fuelPolicy: { type: String, default: 'Full to Full' },
    inspectionStartId: { type: mongoose.Schema.Types.ObjectId, ref: 'Inspection' },
    inspectionEndId: { type: mongoose.Schema.Types.ObjectId, ref: 'Inspection' },
    damageReportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Damage' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('SelfDriveBooking', selfDriveBookingSchema);
