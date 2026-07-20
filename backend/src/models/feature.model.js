const mongoose = require('mongoose');

const featureSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    displayName: { type: String, required: true },
    featureType: {
      type: String,
      enum: ['vehicle_limit', 'sale_listing', 'agreement', 'review_access', 'competitor_offer', 'aadhaar_verified', 'booking_leads', 'custom'],
      default: 'custom'
    },
    appliesTo: {
      type: [String],
      enum: ['self_drive', 'cab', 'ride_share', 'transport', 'car_sell', 'all'],
      default: ['all']
    },
    unlockBy: { type: String, enum: ['payment', 'referral', 'both'], default: 'referral' },
    referralCost: { type: Number, default: 0 },
    verifiedReferralRequired: { type: Number, default: 0 },
    unverifiedReferralAllowed: { type: Number, default: 0 },
    paymentAmount: { type: Number, default: 0 },
    validityDays: { type: Number, default: 0 }, // 0 or null for lifetime
    vehicleLimitGranted: { type: Number, default: 0 },
    bookingLimitGranted: { type: Number, default: 0 },
    leadCreditsGranted: { type: Number, default: 0 },
    listingLimitGranted: { type: Number, default: 0 },
    reviewAccessGranted: { type: Boolean, default: false },
    competitorOfferAccessGranted: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feature', featureSchema);
