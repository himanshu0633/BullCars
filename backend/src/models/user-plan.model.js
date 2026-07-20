const mongoose = require('mongoose');

const userPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
    vehicleLimit: { type: Number, default: 0 },
    currentUsage: { type: Number, default: 0 },
    availableSlots: { type: Number, default: 0 },
    activatedAt: { type: Date, default: Date.now },
    expiresAt: Date, // null means lifetime
    activationModeUsed: { type: String, enum: ['referral', 'payment', 'mixed'], required: true },
    autoRenew: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'expired', 'inactive'], default: 'active', index: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('UserPlan', userPlanSchema);
