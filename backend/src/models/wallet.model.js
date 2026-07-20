const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema(
  {
    walletId: { type: String, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    balance: { type: Number, default: 0, min: 0 },
    lockedBalance: { type: Number, default: 0, min: 0 },
    totalCredit: { type: Number, default: 0 },
    totalDebit: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'blocked'], default: 'active' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Wallet', walletSchema);
