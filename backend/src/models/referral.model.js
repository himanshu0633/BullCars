const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema(
  {
    referralBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    referralUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    referralCodeUsed: { type: String, required: true },
    referralType: { type: String, default: 'signup' },
    status: { type: String, enum: ['pending', 'verified', 'active', 'rejected'], default: 'active' },
    points: { type: Number, default: 10 },
    rewardGiven: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Referral', referralSchema);
