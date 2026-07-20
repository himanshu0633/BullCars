const WalletTransaction = require('../models/wallet-transaction.model');
const walletService = require('../services/wallet.service');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

function targetUser(req) {
  return req.params.userId || req.user.id;
}

exports.getWallet = asyncHandler(async (req, res) => success(res, 'Wallet fetched', await walletService.getOrCreateWallet(targetUser(req))));

exports.history = asyncHandler(async (req, res) => success(res, 'Wallet history fetched', await WalletTransaction.find({ userId: targetUser(req) }).sort({ createdAt: -1 })));

exports.credit = asyncHandler(async (req, res) => success(res, 'Wallet credited', await walletService.credit(targetUser(req), req.body.amount, {
  referenceType: req.body.referenceType,
  referenceId: req.body.referenceId,
  description: req.body.description || req.body.reason,
  type: req.body.type
})));

exports.debit = asyncHandler(async (req, res) => {
  try {
    return success(res, 'Wallet debited', await walletService.debit(targetUser(req), req.body.amount, {
      referenceType: req.body.referenceType,
      referenceId: req.body.referenceId,
      description: req.body.description || req.body.reason,
      type: req.body.type
    }));
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message, errors: [] });
  }
});

exports.hold = asyncHandler(async (req, res) => {
  try {
    return success(res, 'Wallet amount held', await walletService.hold(targetUser(req), req.body.amount, req.body));
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message, errors: [] });
  }
});

exports.release = asyncHandler(async (req, res) => {
  try {
    return success(res, 'Wallet hold released', await walletService.release(targetUser(req), req.body.amount, req.body));
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message, errors: [] });
  }
});

exports.refund = asyncHandler(async (req, res) => success(res, 'Refund credited to wallet', await walletService.credit(targetUser(req), req.body.amount, {
  type: 'refund',
  referenceType: req.body.referenceType,
  referenceId: req.body.referenceId,
  description: req.body.description || 'Refund credited'
})));

exports.statement = asyncHandler(async (req, res) => {
  const wallet = await walletService.getOrCreateWallet(targetUser(req));
  const transactions = await WalletTransaction.find({ walletId: wallet._id }).sort({ createdAt: -1 });
  return success(res, 'Wallet statement fetched', { wallet, transactions });
});
