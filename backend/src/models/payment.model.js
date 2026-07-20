const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    paymentId: { type: String, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', index: true },
    subscriptionId: String,
    amount: { type: Number, required: true, min: 0 },
    paymentFor: { type: String, required: true },
    paymentMethod: { type: String, enum: ['razorpay', 'cash', 'wallet', 'manual_admin'], required: true },
    gatewayOrderId: String,
    gatewayPaymentId: String,
    gatewaySignature: String,
    status: { type: String, enum: ['pending', 'success', 'failed', 'refunded', 'partially_refunded'], default: 'pending' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
