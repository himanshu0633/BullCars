const mongoose = require('mongoose');

const ruleSchema = new mongoose.Schema(
  {
    ruleName: { type: String, required: true },
    targetType: { type: String, enum: ['personal_partner', 'business_owner', 'driver_partner'], required: true, index: true },
    serviceType: { type: String, enum: ['self_drive', 'cab', 'ride_share', 'transport', 'car_sell', 'all'], default: 'all' },
    unlockBy: { type: String, enum: ['payment', 'referral', 'both'], default: 'referral' },
    paymentAmount: { type: Number, default: 0 },
    referralRequired: { type: Number, default: 0 },
    verifiedReferralRequired: { type: Number, default: 0 },
    unverifiedReferralAllowed: { type: Number, default: 0 },
    vehicleLimit: { type: Number, default: 1 },
    bookingLimit: { type: Number, default: 0 },
    leadCredits: { type: Number, default: 0 },
    reviewAccess: { type: Boolean, default: false },
    competitorOfferAccess: { type: Boolean, default: false },
    listingLimit: { type: Number, default: 0 },
    validityDays: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Rule', ruleSchema);
