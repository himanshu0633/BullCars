const Payment = require('../models/payment.model');
const Refund = require('../models/refund.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const makeId = require('../utils/id');
const walletService = require('../services/wallet.service');
const { createPdfDocument } = require('../services/pdf.service');

exports.create = asyncHandler(async (req, res) => success(res, 'Refund created', await Refund.create({
  ...req.body,
  refundId: makeId('REF'),
  userId: req.body.userId || req.user.id
}), 201));

exports.approve = asyncHandler(async (req, res) => {
  const refund = await Refund.findByIdAndUpdate(req.params.id, { status: 'approved', processedBy: req.user.id }, { new: true });
  if (!refund) return res.status(404).json({ success: false, message: 'Refund not found', errors: [] });
  return success(res, 'Refund approved', refund);
});

exports.reject = asyncHandler(async (req, res) => {
  const refund = await Refund.findByIdAndUpdate(req.params.id, { status: 'rejected', processedBy: req.user.id }, { new: true });
  if (!refund) return res.status(404).json({ success: false, message: 'Refund not found', errors: [] });
  return success(res, 'Refund rejected', refund);
});

exports.process = asyncHandler(async (req, res) => {
  const refund = await Refund.findById(req.params.id);
  if (!refund) return res.status(404).json({ success: false, message: 'Refund not found', errors: [] });
  if (refund.refundMethod === 'wallet') await walletService.credit(refund.userId, refund.amount, { type: 'refund', referenceType: 'refund', referenceId: refund.refundId, description: refund.reason });
  refund.status = 'processed';
  refund.processedBy = req.user.id;
  await refund.save();
  if (refund.paymentId) await Payment.findByIdAndUpdate(refund.paymentId, { status: 'refunded' });
  return success(res, 'Refund processed', refund);
});

exports.history = asyncHandler(async (req, res) => success(res, 'Refund history fetched', await Refund.find({ userId: req.params.userId || req.user.id }).sort({ createdAt: -1 })));

exports.receipt = asyncHandler(async (req, res) => {
  const refund = await Refund.findById(req.params.id);
  if (!refund) return res.status(404).json({ success: false, message: 'Refund not found', errors: [] });
  return success(res, 'Refund receipt generated', createPdfDocument('refund-receipt', refund.refundId, refund));
});
