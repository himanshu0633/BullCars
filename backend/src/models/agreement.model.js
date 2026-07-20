const mongoose = require('mongoose');

const agreementSchema = new mongoose.Schema(
  {
    agreementId: { type: String, unique: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    agreementType: { type: String, enum: ['self_drive_agreement', 'cab_booking_agreement', 'ride_sharing_agreement', 'transport_agreement'], required: true },
    templateId: { type: mongoose.Schema.Types.ObjectId, ref: 'AgreementTemplate', required: true },
    generatedContent: String,
    generatedPdfUrl: String,
    customerSignature: String,
    ownerSignature: String,
    signedAt: Date,
    otp: String,
    otpExpiresAt: Date,
    status: { type: String, enum: ['generated', 'partially_signed', 'signed', 'cancelled'], default: 'generated' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Agreement', agreementSchema);
