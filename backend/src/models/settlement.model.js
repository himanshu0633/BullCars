const mongoose = require('mongoose');

const settlementSchema = new mongoose.Schema(
  {
    settlementId: { type: String, unique: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    journeyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    baseRent: { type: Number, default: 0 },
    extraKm: { type: Number, default: 0 },
    extraKmCharge: { type: Number, default: 0 },
    lateMinutes: { type: Number, default: 0 },
    lateCharge: { type: Number, default: 0 },
    fuelCharge: { type: Number, default: 0 },
    damageCharge: { type: Number, default: 0 },
    cleaningCharge: { type: Number, default: 0 },
    driverCharge: { type: Number, default: 0 },
    platformCommission: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    securityDeposit: { type: Number, default: 0 },
    adjustedFromDeposit: { type: Number, default: 0 },
    refundAmount: { type: Number, default: 0 },
    finalAmount: { type: Number, default: 0 },
    auditLogs: { type: [Object], default: [] },
    status: { type: String, enum: ['draft', 'approved', 'customer_accepted', 'customer_rejected', 'completed'], default: 'draft' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settlement', settlementSchema);
