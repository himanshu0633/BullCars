const Review = require('../models/review.model');
const Dispute = require('../models/dispute.model');
const UserFeature = require('../models/user-feature.model');
const trustScore = require('../services/trust-score.service');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

exports.create = asyncHandler(async (req, res) => {
  const review = await Review.create({ ...req.body, reviewBy: req.user.id });
  await trustScore.calculate(req.body.entityType || 'owner', review.reviewTo);
  return success(res, 'Review submitted', review, 201);
});

exports.forUser = asyncHandler(async (req, res) => {
  const targetUserId = req.params.userId;
  const isSelf = req.user.id === targetUserId;
  const isAdmin = req.user.role === 'admin';

  let reviewsLocked = false;
  if (!isSelf && !isAdmin) {
    // Check if the requester has unlocked the view_reviews feature
    const activeFeature = await UserFeature.findOne({
      userId: req.user.id,
      featureType: 'view_reviews',
      isActive: true,
      $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }]
    });
    if (!activeFeature) {
      reviewsLocked = true;
    }
  }

  let reviews = [];
  if (!reviewsLocked) {
    reviews = await Review.find({ reviewTo: targetUserId, visibility: 'public', status: 'active' })
      .populate('reviewBy', 'name')
      .populate('replies.replyBy', 'name')
      .sort({ createdAt: -1 });
  }

  const disputeUnderReview = await Dispute.exists({
    $or: [{ ownerId: targetUserId }, { customerId: targetUserId }, { raisedBy: targetUserId }, { raisedAgainst: targetUserId }],
    status: { $in: ['open', 'waiting_owner_reply', 'waiting_customer_reply', 'admin_review', 'under_review'] }
  });

  return success(res, reviewsLocked ? 'Reviews are locked. Unlock to view.' : 'Reviews fetched', {
    reviews,
    reviewsLocked,
    disputeUnderReview: Boolean(disputeUnderReview)
  });
});

exports.createReply = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ success: false, message: 'Reply text is required' });
  }

  const review = await Review.findById(req.params.id);
  if (!review) {
    return res.status(404).json({ success: false, message: 'Review not found' });
  }

  review.replies.push({
    text,
    replyBy: req.user.id,
    createdAt: new Date()
  });

  await review.save();
  
  // Populate the reply author name for response
  const updatedReview = await Review.findById(review._id)
    .populate('reviewBy', 'name')
    .populate('replies.replyBy', 'name');

  return success(res, 'Reply posted successfully', updatedReview, 201);
});
