const TrustScore = require('../models/trust-score.model');
const Dispute = require('../models/dispute.model');
const trustScoreService = require('../services/trust-score.service');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

exports.calculate = asyncHandler(async (req, res) => success(res, 'Trust score calculated', await trustScoreService.calculate(req.body.entityType, req.body.entityId, req.body.factors || {})));

exports.get = asyncHandler(async (req, res) => {
  const trustScore = await TrustScore.findOne({ entityType: req.params.entityType, entityId: req.params.entityId });
  if (!trustScore) return res.status(404).json({ success: false, message: 'Trust score not found', errors: [] });
  const disputePending = await Dispute.exists({
    $or: [{ ownerId: req.params.entityId }, { customerId: req.params.entityId }, { raisedBy: req.params.entityId }, { raisedAgainst: req.params.entityId }],
    status: { $in: ['open', 'waiting_owner_reply', 'waiting_customer_reply', 'admin_review', 'under_review'] }
  });
  return success(res, 'Trust score fetched', { ...trustScore.toObject(), disputePending: Boolean(disputePending) });
});

exports.recalculate = asyncHandler(async (req, res) => success(res, 'Trust score recalculated', await trustScoreService.calculate(req.params.entityType, req.params.entityId)));

exports.override = asyncHandler(async (req, res) => {
  const score = Math.max(0, Math.min(100, Number(req.body.score)));
  const grade = trustScoreService.gradeFor(score);
  const trustScore = await TrustScore.findOneAndUpdate(
    { entityType: req.params.entityType, entityId: req.params.entityId },
    {
      score,
      grade,
      factors: req.body.factors || {},
      lastCalculatedAt: new Date(),
      $push: { history: { score, grade, factors: req.body.factors || {}, overriddenBy: req.user.id, reason: req.body.reason, calculatedAt: new Date() } }
    },
    { new: true, upsert: true }
  );
  return success(res, 'Trust score overridden', trustScore);
});

exports.history = asyncHandler(async (req, res) => {
  const trustScore = await TrustScore.findOne({ entityType: req.params.entityType, entityId: req.params.entityId });
  if (!trustScore) return res.status(404).json({ success: false, message: 'Trust score not found', errors: [] });
  return success(res, 'Trust score history fetched', trustScore.history);
});
