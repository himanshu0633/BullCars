const crypto = require('crypto');
const env = require('../config/env');
const Payment = require('../models/payment.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const makeId = require('../utils/id');
const walletService = require('../services/wallet.service');
const { createPdfDocument } = require('../services/pdf.service');

exports.createOrder = asyncHandler(async (req, res) => {
  const payment = await Payment.create({
    paymentId: makeId('PAY'),
    userId: req.body.userId || req.user.id,
    bookingId: req.body.bookingId,
    subscriptionId: req.body.subscriptionId,
    amount: req.body.amount,
    paymentFor: req.body.paymentFor,
    paymentMethod: req.body.paymentMethod || 'razorpay',
    gatewayOrderId: req.body.paymentMethod === 'razorpay' ? makeId('RZPORDER') : undefined,
    status: 'pending'
  });
  return success(res, 'Payment order created', {
    payment,
    razorpayConfigured: Boolean(env.razorpay.keyId && env.razorpay.keySecret)
  }, 201);
});

exports.verify = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) return res.status(404).json({ success: false, message: 'Payment not found', errors: [] });
  if (payment.paymentMethod === 'razorpay' && env.razorpay.keySecret && req.body.gatewaySignature) {
    const expected = crypto.createHmac('sha256', env.razorpay.keySecret).update(`${payment.gatewayOrderId}|${req.body.gatewayPaymentId}`).digest('hex');
    if (expected !== req.body.gatewaySignature) return res.status(400).json({ success: false, message: 'Invalid Razorpay signature', errors: [] });
  }
  payment.gatewayPaymentId = req.body.gatewayPaymentId;
  payment.gatewaySignature = req.body.gatewaySignature;
  payment.status = 'success';
  await payment.save();
  return success(res, 'Payment verified', payment);
});

exports.markCash = asyncHandler(async (req, res) => {
  const payment = await Payment.create({
    paymentId: makeId('PAY'),
    userId: req.body.userId || req.user.id,
    bookingId: req.body.bookingId,
    amount: req.body.amount,
    paymentFor: req.body.paymentFor || 'booking',
    paymentMethod: 'cash',
    status: 'success'
  });
  return success(res, 'Cash payment marked', payment, 201);
});

exports.adminManual = asyncHandler(async (req, res) => {
  const payment = await Payment.create({
    paymentId: makeId('PAY'),
    userId: req.body.userId,
    bookingId: req.body.bookingId,
    amount: req.body.amount,
    paymentFor: req.body.paymentFor || 'manual_adjustment',
    paymentMethod: 'manual_admin',
    status: req.body.status || 'success'
  });
  if (req.body.creditWallet) await walletService.credit(req.body.userId, req.body.amount, { referenceType: 'payment', referenceId: payment.paymentId, description: req.body.reason });
  return success(res, 'Manual admin payment recorded', payment, 201);
});

exports.history = asyncHandler(async (req, res) => success(res, 'Payment history fetched', await Payment.find({ userId: req.params.userId || req.user.id }).sort({ createdAt: -1 })));

exports.byBooking = asyncHandler(async (req, res) => success(res, 'Booking payments fetched', await Payment.find({ bookingId: req.params.bookingId }).sort({ createdAt: -1 })));

exports.receipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) return res.status(404).json({ success: false, message: 'Payment not found', errors: [] });
  return success(res, 'Payment receipt generated', createPdfDocument('payment-receipt', payment.paymentId, payment));
});
