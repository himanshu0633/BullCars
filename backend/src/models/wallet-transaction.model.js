const mongoose = require('mongoose');

const walletTransactionSchema = new mongoose.Schema(
  {
    transactionId: { type: String, unique: true, index: true },
    walletId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wallet', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['credit', 'debit', 'hold', 'release', 'refund', 'bonus', 'penalty'], required: true },
    amount: { type: Number, required: true, min: 0 },
    referenceType: String,
    referenceId: String,
    description: String,
    status: { type: String, enum: ['pending', 'success', 'failed'], default: 'success' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('WalletTransaction', walletTransactionSchema);
