const Feature = require('../models/feature.model');
const Referral = require('../models/referral.model');
const UserFeature = require('../models/user-feature.model');
const User = require('../models/user.model');
const walletDbService = require('../services/wallet.service');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

// Check if user is Aadhaar verified (needs details + active feature)
exports.isAadhaarVerified = async (userId) => {
  const user = await User.findById(userId);
  if (!user || !user.aadhaarDetails || !user.aadhaarDetails.aadhaarNumber) {
    return false;
  }
  const activeFeature = await UserFeature.findOne({
    userId,
    featureType: 'aadhaar_verification',
    isActive: true,
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }]
  });
  return !!activeFeature;
};

// List available features
exports.list = asyncHandler(async (req, res) => {
  const features = await Feature.find({ isActive: { $ne: false } });
  
  // Also fetch user's active unlocks to show remaining counts/validity
  const activeUnlocks = await UserFeature.find({
    userId: req.user.id,
    isActive: true,
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }]
  });

  return success(res, 'Features list fetched successfully', { features, activeUnlocks });
});

exports.create = asyncHandler(async (req, res) => {
  const feature = await Feature.create(req.body);
  return success(res, 'Feature created', feature, 201);
});

exports.update = asyncHandler(async (req, res) => {
  const feature = await Feature.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!feature) return res.status(404).json({ success: false, message: 'Feature not found' });
  return success(res, 'Feature updated', feature);
});

exports.deactivate = asyncHandler(async (req, res) => {
  const feature = await Feature.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!feature) return res.status(404).json({ success: false, message: 'Feature not found' });
  return success(res, 'Feature deactivated', feature);
});

// Unlock feature using referral points or cash
exports.unlock = asyncHandler(async (req, res) => {
  const { featureId, method } = req.body;
  if (!featureId || !['referral', 'payment'].includes(method)) {
    return res.status(400).json({ success: false, message: 'Invalid arguments' });
  }

  const feature = await Feature.findById(featureId);
  if (!feature) {
    return res.status(404).json({ success: false, message: 'Feature not found' });
  }

  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  if (method === 'referral') {
    if (!['referral', 'both'].includes(feature.unlockBy)) {
      return res.status(400).json({ success: false, message: 'This feature cannot be unlocked by referral' });
    }
    const verifiedCount = await Referral.countDocuments({ referralBy: user._id, status: { $in: ['verified', 'active'] } });
    const totalCount = await Referral.countDocuments({ referralBy: user._id, status: { $ne: 'rejected' } });
    const unverifiedCount = Math.max(totalCount - verifiedCount, 0);
    if (verifiedCount < (feature.verifiedReferralRequired || 0)) {
      return res.status(400).json({ success: false, message: `Need ${feature.verifiedReferralRequired} verified referrals` });
    }
    if (unverifiedCount < (feature.unverifiedReferralAllowed || 0)) {
      return res.status(400).json({ success: false, message: `Need ${feature.unverifiedReferralAllowed} unverified referrals` });
    }
    if (user.points < feature.referralCost) {
      return res.status(400).json({ success: false, message: 'Insufficient referral points' });
    }
    user.points -= feature.referralCost;
    await user.save();
  } else {
    if (!['payment', 'both'].includes(feature.unlockBy)) {
      return res.status(400).json({ success: false, message: 'This feature cannot be unlocked by payment' });
    }
    try {
      await walletDbService.debit(user._id, feature.paymentAmount, {
        referenceType: 'feature_unlock',
        note: `Unlocked feature ${feature.displayName}`
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  // Calculate expiration date
  let expiresAt = null;
  if (feature.validityDays > 0) {
    expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + feature.validityDays);
  }

  const userFeature = await UserFeature.create({
    userId: user._id,
    featureId: feature._id,
    featureType: feature.name,
    capabilityType: feature.featureType,
    appliesTo: feature.appliesTo,
    expiresAt,
    vehicleLimitGranted: feature.vehicleLimitGranted,
    bookingLimitGranted: feature.bookingLimitGranted,
    leadCreditsGranted: feature.leadCreditsGranted,
    listingLimitGranted: feature.listingLimitGranted,
    reviewAccessGranted: feature.reviewAccessGranted,
    competitorOfferAccessGranted: feature.competitorOfferAccessGranted,
    unlockedAt: new Date(),
    isActive: true
  });

  // If Aadhar verified is unlocked, and user already has Aadhar details, update user's flag
  if (feature.name === 'aadhaar_verification' || feature.featureType === 'aadhaar_verified') {
    user.isAadhaarVerified = true;
    await user.save();
  }

  return success(res, `${feature.displayName} unlocked successfully`, { userFeature, userPoints: user.points }, 201);
});

// Verify Aadhaar (Saves Aadhaar details, returns whether successfully verified depending on feature)
exports.verifyAadhaar = asyncHandler(async (req, res) => {
  const { aadhaarNumber, nameOnAadhaar } = req.body;
  if (!aadhaarNumber || !nameOnAadhaar) {
    return res.status(400).json({ success: false, message: 'Aadhaar number and Name on Aadhaar are required' });
  }

  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  user.aadhaarDetails = {
    aadhaarNumber,
    nameOnAadhaar,
    verifiedAt: new Date()
  };

  const hasFeature = await exports.isAadhaarVerified(user._id);
  user.isAadhaarVerified = hasFeature;
  await user.save();

  return success(
    res,
    hasFeature
      ? 'Aadhaar details verified successfully!'
      : 'Aadhaar details saved. Please unlock the Aadhaar Verification Feature to complete verification.',
    { user }
  );
});
