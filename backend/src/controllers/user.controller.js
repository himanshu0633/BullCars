const User = require('../models/user.model');
const Dispute = require('../models/dispute.model');
const UserPlan = require('../models/user-plan.model');
const Plan = require('../models/plan.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  const activeDisputeTickets = await Dispute.countDocuments({
    $or: [{ ownerId: req.user.id }, { customerId: req.user.id }, { raisedBy: req.user.id }, { raisedAgainst: req.user.id }],
    status: { $in: ['open', 'waiting_owner_reply', 'waiting_customer_reply', 'admin_review', 'under_review'] }
  });
  return success(res, 'Profile fetched', { ...user, activeDisputeTickets });
});

exports.list = asyncHandler(async (req, res) => {
  const users = await User.find(req.query).sort({ createdAt: -1 });
  return success(res, 'Users fetched', users);
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { status: req.params.status }, { new: true });
  return success(res, `User ${req.params.status}`, user);
});

// Update Profile DOB, gender, address
exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, dob, gender, address, savedAddresses } = req.body;
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  if (name) user.name = name;
  if (dob) user.dob = new Date(dob);
  if (gender) user.gender = gender;
  if (address) user.address = { ...user.address, ...address };
  if (savedAddresses) user.savedAddresses = savedAddresses;

  await user.save();
  return success(res, 'Profile updated successfully', user);
});

// Set Customer preferences
exports.updatePreferences = asyncHandler(async (req, res) => {
  const { selfDrive, rideShare } = req.body;
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  if (selfDrive) user.preferences.selfDrive = { ...user.preferences.selfDrive, ...selfDrive };
  if (rideShare) user.preferences.rideShare = { ...user.preferences.rideShare, ...rideShare };

  await user.save();
  return success(res, 'Preferences updated successfully', user);
});

// Wishlist actions (save cars, ride-share, owners)
exports.wishlistAction = asyncHandler(async (req, res) => {
  const { action, itemType, itemId } = req.body; // action: add / remove, itemType: vehicles / rides / owners
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  if (!user.wishlist) {
    user.wishlist = { vehicles: [], rides: [], owners: [] };
  }

  const list = user.wishlist[itemType];
  if (!list) return res.status(400).json({ success: false, message: 'Invalid item type' });

  const index = list.indexOf(itemId);
  if (action === 'add' && index === -1) {
    list.push(itemId);
  } else if (action === 'remove' && index !== -1) {
    list.splice(index, 1);
  }

  await user.save();
  return success(res, `Item ${action}ed in wishlist`, user);
});

// Favourite owners
exports.favouriteOwner = asyncHandler(async (req, res) => {
  const { action, ownerId } = req.body; // action: add / remove
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  const index = user.favouriteOwners.indexOf(ownerId);
  if (action === 'add' && index === -1) {
    user.favouriteOwners.push(ownerId);
  } else if (action === 'remove' && index !== -1) {
    user.favouriteOwners.splice(index, 1);
  }

  await user.save();
  return success(res, `Owner ${action === 'add' ? 'added to' : 'removed from'} favourites`, user);
});

// Block/unblock owners
exports.blockOwner = asyncHandler(async (req, res) => {
  const { action, ownerId } = req.body; // action: block / unblock
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  const index = user.blockedOwners.indexOf(ownerId);
  if (action === 'block' && index === -1) {
    user.blockedOwners.push(ownerId);
    // Automatically remove from favourites if blocked
    const favIndex = user.favouriteOwners.indexOf(ownerId);
    if (favIndex !== -1) user.favouriteOwners.splice(favIndex, 1);
  } else if (action === 'unblock' && index !== -1) {
    user.blockedOwners.splice(index, 1);
  }

  await user.save();
  return success(res, `Owner ${action}ed successfully`, user);
});

// Emergency Contacts
exports.updateEmergencyContacts = asyncHandler(async (req, res) => {
  const { contacts } = req.body; // array of contacts
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  // Limit of emergency contacts (default 5, configurable)
  const maxLimit = 5;
  if (contacts.length > maxLimit) {
    return res.status(400).json({ success: false, message: `Emergency contacts limit exceeded (max ${maxLimit} allowed)` });
  }

  user.emergencyContacts = contacts;
  await user.save();
  return success(res, 'Emergency contacts updated successfully', user);
});

// Document Update Request
exports.requestDocumentUpdate = asyncHandler(async (req, res) => {
  const { documentType, newDocument, reason } = req.body; // documentType: drivingLicense / identityProof
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  const oldDoc = documentType === 'drivingLicense' ? user.documents.drivingLicense : user.documents.identityProof;

  user.documentUpdateRequests.push({
    documentType,
    oldDocument: oldDoc,
    newDocument,
    reason,
    status: 'pending',
    createdAt: new Date()
  });

  // Mark DL/ID status as pending validation
  if (documentType === 'drivingLicense') {
    user.documents.drivingLicense.status = 'pending';
  } else {
    user.documents.identityProof.status = 'pending';
  }

  await user.save();
  return success(res, 'Document update request submitted to Admin', user);
});

// Purchase subscription plan offline (offline verify)
exports.purchasePlan = asyncHandler(async (req, res) => {
  const { planId, activationMode } = req.body;
  const plan = await Plan.findById(planId);
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });

  // Validate referral points if referral mode
  const user = await User.findById(req.user.id);
  if (activationMode === 'referral' && user.referralPointsWallet.availablePoints < plan.referralRequired) {
    return res.status(400).json({ success: false, message: 'Insufficient referral points in wallet' });
  }

  const userPlan = await UserPlan.create({
    userId: req.user.id,
    planId: plan._id,
    vehicleLimit: plan.vehicleLimit,
    availableSlots: plan.vehicleLimit,
    activationModeUsed: activationMode,
    expiresAt: plan.durationDays > 0 ? new Date(Date.now() + plan.durationDays * 86400000) : null,
    status: activationMode === 'referral' ? 'active' : 'pending_approval' // payments need admin verify
  });

  if (activationMode === 'referral') {
    user.referralPointsWallet.availablePoints -= plan.referralRequired;
    user.referralPointsWallet.usedPoints += plan.referralRequired;
    // Recalculate level
    const points = user.referralPointsWallet.lifetimePoints;
    if (points >= 1000) user.referralLevel = 'Platinum';
    else if (points >= 500) user.referralLevel = 'Gold';
    else if (points >= 100) user.referralLevel = 'Silver';
    else user.referralLevel = 'Bronze';
    await user.save();
  }

  return success(res, 'Plan purchase successful', userPlan);
});

// Fetch user plans
exports.getPlans = asyncHandler(async (req, res) => {
  const userPlans = await UserPlan.find({ userId: req.user.id }).populate('planId');
  return success(res, 'User plans fetched', userPlans);
});
