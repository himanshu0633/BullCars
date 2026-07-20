const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
  {
    planName: { type: String, required: true },
    module: { type: String, enum: ['self_drive', 'ride_share', 'cab', 'transport', 'all'], required: true },
    vehicleLimit: { type: Number, default: 0 },
    bookingLimit: { type: Number, default: 0 },
    durationDays: { type: Number, default: 30 }, // 0 means lifetime
    referralRequired: { type: Number, default: 0 },
    price: { type: Number, default: 0 },
    activationMode: { type: String, enum: ['referral', 'payment', 'mixed'], default: 'referral' },
    features: {
      analytics: { type: Boolean, default: false },
      crm: { type: Boolean, default: false },
      reviewAccess: { type: Boolean, default: false },
      premiumBadge: { type: Boolean, default: false }
    },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Plan', planSchema);
