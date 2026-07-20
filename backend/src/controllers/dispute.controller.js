const Dispute = require('../models/dispute.model');
const Journey = require('../models/journey.model');
const Refund = require('../models/refund.model');
const User = require('../models/user.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const makeId = require('../utils/id');
const trustScore = require('../services/trust-score.service');
const disputeTicket = require('../services/dispute-ticket.service');
const walletService = require('../services/wallet.service');

exports.raise = asyncHandler(async (req, res) => {
  const journey = req.body.journeyId ? await Journey.findById(req.body.journeyId) : null;
  const raisedAgainst = req.body.raisedAgainst || req.body.againstUser || (journey && String(journey.customerId) === req.user.id ? journey.ownerId : journey?.customerId);
  const dispute = await disputeTicket.createTicket({
    journey,
    bookingId: req.body.bookingId,
    ownerId: req.body.ownerId,
    customerId: req.body.customerId,
    vehicleId: req.body.vehicleId,
    raisedBy: req.user.id,
    raisedAgainst,
    reason: req.body.reason,
    description: req.body.description,
    images: req.body.images || req.body.proofImages || [],
    videos: req.body.videos || req.body.proofVideos || []
  });
  if (journey) {
    journey.setStatus('disputed', req.user.id, 'Dispute raised');
    journey.auditLogs.push({ action: 'dispute_raised', by: req.user.id, at: new Date(), ticketId: dispute.ticketId, reason: dispute.reason });
    await journey.save();
  }
  if (dispute.customerId) await trustScore.calculate('customer', dispute.customerId);
  if (dispute.ownerId) await trustScore.calculate('owner', dispute.ownerId);
  return success(res, 'Dispute raised', dispute, 201);
});

exports.uploadProof = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found', errors: [] });
  dispute.images.push(...(req.body.images || []));
  dispute.videos.push(...(req.body.videos || []));
  dispute.proofImages.push(...(req.body.images || req.body.proofImages || []));
  dispute.proofVideos.push(...(req.body.videos || req.body.proofVideos || []));
  dispute.timeline.push({ action: 'proof_uploaded', by: req.user.id, at: new Date() });
  await dispute.save();
  return success(res, 'Dispute proof uploaded', dispute);
});

exports.reply = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.body.disputeId || req.params.id);
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found', errors: [] });
  const isOwner = String(dispute.ownerId) === req.user.id;
  const isCustomer = String(dispute.customerId) === req.user.id;
  if (req.user.role !== 'admin' && !isOwner && !isCustomer) return res.status(403).json({ success: false, message: 'Dispute access denied', errors: [] });
  if (isOwner) dispute.ownerStatement = req.body.statement || dispute.ownerStatement;
  if (isCustomer) dispute.customerStatement = req.body.statement || dispute.customerStatement;
  dispute.chatHistory.push({ by: req.user.id, message: req.body.statement, at: new Date(), images: req.body.images || [], videos: req.body.videos || [] });
  dispute.timeline.push({ action: 'reply_added', by: req.user.id, at: new Date() });
  dispute.status = isOwner ? 'waiting_customer_reply' : isCustomer ? 'waiting_owner_reply' : 'admin_review';
  await dispute.save();
  return success(res, 'Dispute reply saved', dispute);
});

exports.get = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findOne({ $or: [{ _id: req.params.id }, { ticketId: req.params.id }, { disputeId: req.params.id }] })
    .populate('bookingId journeyId ownerId customerId vehicleId raisedBy raisedAgainst');
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found', errors: [] });
  const allowed = [dispute.ownerId?._id, dispute.customerId?._id, dispute.raisedBy?._id, dispute.raisedAgainst?._id].filter(Boolean).map(String);
  if (req.user.role !== 'admin' && !allowed.includes(req.user.id)) return res.status(403).json({ success: false, message: 'Dispute access denied', errors: [] });
  return success(res, 'Dispute fetched', dispute);
});

exports.adminReview = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findByIdAndUpdate(req.params.id, {
    status: 'under_review',
    adminDecision: req.body.adminDecision
  }, { new: true });
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found', errors: [] });
  return success(res, 'Dispute moved under review', dispute);
});

exports.addResolution = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findByIdAndUpdate(req.params.id, {
    status: req.body.status || 'resolved',
    resolutionNotes: req.body.resolutionNotes,
    adminDecision: req.body.adminDecision
  }, { new: true });
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found', errors: [] });
  return success(res, 'Dispute resolution added', dispute);
});

exports.adminResolve = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findOneAndUpdate(
    { $or: [{ _id: req.body.disputeId || req.params.id }, { ticketId: req.body.disputeId || req.params.id }, { disputeId: req.body.disputeId || req.params.id }] },
    {
      status: req.body.status || 'resolved',
      adminDecision: req.body.adminDecision,
      resolutionNotes: req.body.resolutionNotes,
      $push: { timeline: { action: 'admin_resolved', by: req.user.id, at: new Date(), decision: req.body.adminDecision } }
    },
    { new: true }
  );
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found', errors: [] });
  if (req.body.updateTrustScore && dispute.customerId) await trustScore.calculate('customer', dispute.customerId);
  if (req.body.updateTrustScore && dispute.ownerId) await trustScore.calculate('owner', dispute.ownerId);
  return success(res, 'Dispute resolved by admin', dispute);
});

exports.adminAction = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findOne({ $or: [{ _id: req.params.id }, { ticketId: req.params.id }, { disputeId: req.params.id }] });
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found', errors: [] });

  const action = req.body.action;
  const amount = Number(req.body.amount || 0);
  let result = null;

  if (action === 'approve_owner') {
    dispute.adminDecision = 'Owner approved';
    dispute.status = 'resolved';
  } else if (action === 'approve_customer') {
    dispute.adminDecision = 'Customer approved';
    dispute.status = 'resolved';
  } else if (action === 'close_ticket') {
    dispute.status = 'closed';
  } else if (action === 'refund') {
    result = await Refund.create({
      refundId: makeId('REF'),
      bookingId: dispute.bookingId,
      userId: dispute.customerId || dispute.raisedBy,
      amount,
      reason: req.body.reason || `Refund from dispute ${dispute.ticketId}`,
      refundMethod: req.body.refundMethod || 'wallet',
      status: 'approved',
      processedBy: req.user.id
    });
    if ((req.body.refundMethod || 'wallet') === 'wallet') {
      await walletService.credit(result.userId, amount, { type: 'refund', referenceType: 'dispute', referenceId: dispute.ticketId, description: result.reason });
      result.status = 'processed';
      await result.save();
    }
  } else if (action === 'penalty' || action === 'deduct_deposit') {
    const targetUser = req.body.userId || dispute.raisedAgainst || dispute.ownerId;
    await walletService.debit(targetUser, amount, { type: 'penalty', referenceType: 'dispute', referenceId: dispute.ticketId, description: req.body.reason || action });
    result = { userId: targetUser, amount };
  } else if (action === 'update_trust_score') {
    if (dispute.customerId) await trustScore.calculate('customer', dispute.customerId);
    if (dispute.ownerId) await trustScore.calculate('owner', dispute.ownerId);
    result = { updated: true };
  } else if (action === 'ban_user') {
    const targetUser = req.body.userId || dispute.raisedAgainst;
    result = await User.findByIdAndUpdate(targetUser, { status: 'blocked' }, { new: true });
  } else {
    return res.status(400).json({ success: false, message: 'Invalid admin action', errors: [] });
  }

  dispute.timeline.push({ action: `admin_${action}`, by: req.user.id, at: new Date(), amount, reason: req.body.reason });
  dispute.resolutionNotes = req.body.reason || dispute.resolutionNotes;
  await dispute.save();
  return success(res, 'Dispute admin action completed', { dispute, result });
});

exports.close = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findByIdAndUpdate(req.params.id, { status: 'closed' }, { new: true });
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found', errors: [] });
  return success(res, 'Dispute closed', dispute);
});
