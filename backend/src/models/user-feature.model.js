const mongoose = require('mongoose');

const userFeatureSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    featureType: {
      type: String,
      required: true,
      trim: true
    },
    featureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Feature' },
    capabilityType: String,
    appliesTo: { type: [String], default: ['all'] },
    unlockedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date }, // null or undefined means lifetime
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

module.exports = mongoose.model('UserFeature', userFeatureSchema);
