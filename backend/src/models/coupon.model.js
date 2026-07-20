const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    couponType: { type: String, enum: ['referral', 'plan_unlock', 'bonus_points', 'festival_campaign', 'custom'], default: 'custom' },
    discountType: { type: String, enum: ['percentage', 'fixed_points', 'fixed_amount'], default: 'percentage' },
    value: { type: Number, required: true },
    maxDiscount: { type: Number, default: 0 },
    minPayment: { type: Number, default: 0 },
    targetType: { type: String, enum: ['all_users', 'selected_users', 'all_owners', 'selected_owners', 'city_wise', 'state_wise'], default: 'all_users' },
    targetUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    targetCities: { type: [String], default: [] },
    targetStates: { type: [String], default: [] },
    expiryDate: Date,
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Coupon', couponSchema);
