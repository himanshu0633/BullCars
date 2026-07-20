const mongoose = require('mongoose');

const businessSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    businessName: { type: String, required: true },
    ownerName: { type: String, required: true },
    businessType: { type: String, enum: ['self_drive', 'cab', 'ride_share', 'transport', 'car_sell'], required: true },
    logo: String,
    mobile: { type: String, required: true },
    email: String,
    gstNumber: String,
    officeAddress: String,
    state: String,
    district: { type: String, index: true },
    city: { type: String, index: true },
    area: String,
    pincode: String,
    documents: { type: [String], default: [] },
    kycConsent: { type: Boolean, default: false },
    kycIdType: {
      type: String,
      enum: ['aadhaar', 'pan', 'voter_id', 'passport', 'driving_license'],
      default: undefined
    },
    kycIdNumber: String,
    kycFrontImage: String,
    kycBackImage: String,
    kycStatus: { type: String, enum: ['not_submitted', 'pending', 'verified', 'rejected'], default: 'not_submitted' },
    kycSubmittedAt: Date,
    kycVerifiedAt: Date,
    kycRejectedAt: Date,
    kycAdminNotes: String,
    approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    planId: String,
    referralCode: String,
    vehicleLimit: { type: Number, default: 0 },
    bookingLimit: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Business', businessSchema);
