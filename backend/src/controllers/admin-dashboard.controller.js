const User = require('../models/user.model');
const Vehicle = require('../models/vehicle.model');
const BookingMaster = require('../models/booking-master.model');
const Partner = require('../models/partner.model');
const Business = require('../models/business.model');
const Plan = require('../models/plan.model');
const UserPlan = require('../models/user-plan.model');
const Coupon = require('../models/coupon.model');
const PopupCampaign = require('../models/popup-campaign.model');
const AuditLog = require('../models/audit-log.model');
const Setting = require('../models/setting.model');
const Dispute = require('../models/dispute.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

// Phase 2: Platform Stats & Overview
exports.getStats = asyncHandler(async (req, res) => {
  const [
    totalCustomers,
    totalOwners,
    totalVehicles,
    selfDriveVehicles,
    rideShareVehicles,
    cabVehicles,
    transportVehicles,
    bookingsCount,
    pendingDlVerifications,
    pendingIdVerifications,
    pendingKycVerifications,
    totalReferralsCount
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'business_owner' }),
    Vehicle.countDocuments({}),
    Vehicle.countDocuments({ selfDriveEnabled: true }),
    Vehicle.countDocuments({ rideShareEnabled: true }),
    Vehicle.countDocuments({ cabEnabled: true }),
    Vehicle.countDocuments({ transportEnabled: true }),
    BookingMaster.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    User.countDocuments({ 'documents.drivingLicense.status': 'pending' }),
    User.countDocuments({ 'documents.identityProof.status': 'pending' }),
    Business.countDocuments({ kycStatus: 'pending' }),
    User.aggregate([
      { $group: { _id: null, total: { $sum: '$referralPointsWallet.availablePoints' } } }
    ])
  ]);

  const bookingStats = { pending: 0, running: 0, confirmed: 0, completed: 0, cancelled: 0 };
  bookingsCount.forEach(item => {
    if (bookingStats[item._id] !== undefined) {
      bookingStats[item._id] = item.count;
    }
  });

  return success(res, 'Stats fetched successfully', {
    overview: {
      totalCustomers,
      totalOwners,
      totalVehicles,
      selfDriveVehicles,
      rideShareVehicles,
      cabVehicles,
      transportVehicles,
      totalReferralPoints: totalReferralsCount[0]?.total || 0
    },
    bookings: bookingStats,
    verifications: {
      pendingDl: pendingDlVerifications,
      pendingId: pendingIdVerifications,
      pendingKyc: pendingKycVerifications
    }
  });
});

// Phase 3 & 4: Verifications Center
exports.verifyDocument = asyncHandler(async (req, res) => {
  const { userId, docType, action, rejectReason } = req.body;
  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  const status = action === 'approve' ? 'verified' : 'rejected';
  
  if (docType === 'drivingLicense') {
    user.documents.drivingLicense.status = status;
    if (status === 'rejected') user.documents.drivingLicense.rejectReason = rejectReason || '';
  } else if (docType === 'identityProof') {
    user.documents.identityProof.status = status;
    if (status === 'rejected') user.documents.identityProof.rejectReason = rejectReason || '';
  }

  // Record Update Requests resolution
  if (user.documentUpdateRequests && user.documentUpdateRequests.length > 0) {
    const pendingRequest = user.documentUpdateRequests.find(r => r.documentType === docType && r.status === 'pending');
    if (pendingRequest) {
      pendingRequest.status = action === 'approve' ? 'approved' : 'rejected';
      if (action === 'approve') {
        // Overlay new fields to current documents
        if (docType === 'drivingLicense') {
          user.documents.drivingLicense.dlNumber = pendingRequest.newDocument.dlNumber;
          user.documents.drivingLicense.expiryDate = pendingRequest.newDocument.expiryDate;
          user.documents.drivingLicense.frontImage = pendingRequest.newDocument.frontImage;
          user.documents.drivingLicense.backImage = pendingRequest.newDocument.backImage;
        } else {
          user.documents.identityProof.idType = pendingRequest.newDocument.idType;
          user.documents.identityProof.idNumber = pendingRequest.newDocument.idNumber;
          user.documents.identityProof.frontImage = pendingRequest.newDocument.frontImage;
          user.documents.identityProof.backImage = pendingRequest.newDocument.backImage;
        }
      }
    }
  }

  await user.save();

  // Create Audit Log
  await AuditLog.create({
    adminId: req.user.id,
    action: `verify_${docType}`,
    targetType: 'User',
    targetId: user._id,
    newValue: { status },
    reason: `Document verification ${status} by admin. Reason: ${rejectReason || 'N/A'}`,
    ip: req.ip || '127.0.0.1',
    device: req.headers['user-agent'] || 'Unknown'
  });

  return success(res, `Document ${status} successfully`, user);
});

// Phase 19: Recommendations Engine
exports.getRecommendations = asyncHandler(async (req, res) => {
  const recommendations = [];

  // 1. Vehicle Recommendations (Idle 30+ days)
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
  const idleVehicles = await Vehicle.find({
    status: 'approved',
    $or: [{ lastBookedAt: { $exists: false } }, { lastBookedAt: null }, { lastBookedAt: { $lt: thirtyDaysAgo } }]
  }).limit(5).populate('ownerId');

  idleVehicles.forEach(vehicle => {
    recommendations.push({
      id: `rec-vehicle-${vehicle._id}`,
      type: 'vehicle',
      targetId: vehicle._id,
      ownerId: vehicle.ownerId?._id,
      title: `${vehicle.brand} ${vehicle.model} (${vehicle.registrationNumber})`,
      message: `Car hasn't been booked in over 30 days. Recommend coupon boost or price reduction.`,
      ownerName: vehicle.ownerId?.name || 'Owner',
      buttons: ['Give Coupon', 'Give 20 Referral Points', 'Recommend Price Reduction']
    });
  });

  // 2. Customer Recommendations (Idle 45+ days)
  const fortyFiveDaysAgo = new Date(Date.now() - 45 * 86400000);
  const idleCustomers = await User.find({
    role: 'customer',
    'userActivity.lastLogin': { $lt: fortyFiveDaysAgo }
  }).limit(5);

  idleCustomers.forEach(customer => {
    recommendations.push({
      id: `rec-customer-${customer._id}`,
      type: 'customer',
      targetId: customer._id,
      title: customer.name,
      message: `Customer inactive for 45+ days. Send a welcome back coupon or push message.`,
      buttons: ['Send Welcome Back Coupon', 'Give Referral Bonus', 'Push Notification']
    });
  });

  return success(res, 'Recommendations generated', recommendations);
});

// Execute action from Recommendation Engine
exports.runRecommendationAction = asyncHandler(async (req, res) => {
  const { action, targetId, type } = req.body;

  if (type === 'customer') {
    const user = await User.findById(targetId);
    if (!user) return res.status(404).json({ success: false, message: 'Customer not found' });

    if (action === 'Give Referral Bonus') {
      user.referralPointsWallet.availablePoints += 50;
      user.referralPointsWallet.lifetimePoints += 50;
      await user.save();
    }
  } else if (type === 'vehicle') {
    const vehicle = await Vehicle.findById(targetId).populate('ownerId');
    if (vehicle && vehicle.ownerId) {
      if (action === 'Give 20 Referral Points') {
        const owner = await User.findById(vehicle.ownerId._id);
        if (owner) {
          owner.referralPointsWallet.availablePoints += 20;
          owner.referralPointsWallet.lifetimePoints += 20;
          await owner.save();
        }
      }
    }
  }

  // Create Audit Log
  await AuditLog.create({
    adminId: req.user.id,
    action: `recommendation_action_${action.toLowerCase().replace(/ /g, '_')}`,
    targetType: type === 'customer' ? 'User' : 'Vehicle',
    targetId,
    reason: `Executed recommendation action: ${action}`,
    ip: req.ip || '127.0.0.1',
    device: req.headers['user-agent'] || 'Unknown'
  });

  return success(res, `Recommendation action '${action}' completed successfully`);
});

// Phase 20: Manual Override center
exports.overrideBooking = asyncHandler(async (req, res) => {
  const { bookingId, newStatus, reason } = req.body;
  if (!reason) {
    return res.status(400).json({ success: false, message: 'Override reason is mandatory' });
  }

  const booking = await BookingMaster.findById(bookingId);
  if (!booking) {
    return res.status(404).json({ success: false, message: 'Booking not found' });
  }

  const oldStatus = booking.status;
  booking.status = newStatus;
  booking.timeline.push({ status: newStatus, changedBy: 'admin', reason: `Manual override: ${reason}`, timestamp: new Date() });
  await booking.save();

  // Create audit log entry
  await AuditLog.create({
    adminId: req.user.id,
    action: 'booking_force_status',
    targetType: 'BookingMaster',
    targetId: booking._id,
    oldValue: { status: oldStatus },
    newValue: { status: newStatus },
    reason,
    ip: req.ip || '127.0.0.1',
    device: req.headers['user-agent'] || 'Unknown'
  });

  return success(res, 'Booking forced status updated successfully', booking);
});

// Reset customer reputation or modify wallet points manually
exports.overrideUserWallet = asyncHandler(async (req, res) => {
  const { userId, actionType, points, reason } = req.body;
  if (!reason) {
    return res.status(400).json({ success: false, message: 'Reason is mandatory' });
  }

  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  const oldPoints = user.referralPointsWallet.availablePoints;
  const change = Number(points || 0);

  if (actionType === 'add') {
    user.referralPointsWallet.availablePoints += change;
    user.referralPointsWallet.lifetimePoints += change;
  } else if (actionType === 'remove') {
    user.referralPointsWallet.availablePoints = Math.max(0, user.referralPointsWallet.availablePoints - change);
  } else if (actionType === 'reset_reputation') {
    user.reputation.trustScore = 100;
    user.reputation.issueHistory = {
      damageCases: 0, fuelDifference: 0, extraKm: 0, lateReturn: 0, cleaningCharges: 0, pendingAmount: 0, unresolvedIssues: 0
    };
  }

  await user.save();

  await AuditLog.create({
    adminId: req.user.id,
    action: `wallet_override_${actionType}`,
    targetType: 'User',
    targetId: user._id,
    oldValue: { points: oldPoints },
    newValue: { points: user.referralPointsWallet.availablePoints, reputation: user.reputation },
    reason,
    ip: req.ip || '127.0.0.1',
    device: req.headers['user-agent'] || 'Unknown'
  });

  return success(res, 'Wallet override applied successfully', user);
});

// Phase 22: Dynamic Global Settings Toggle (e.g. OTP bypass)
exports.toggleGlobalSetting = asyncHandler(async (req, res) => {
  const { key, value } = req.body;
  const setting = await Setting.findOneAndUpdate({ key }, { value }, { new: true, upsert: true });

  await AuditLog.create({
    adminId: req.user.id,
    action: `toggle_setting_${key}`,
    targetType: 'Setting',
    newValue: { key, value },
    reason: `Modified dynamic setting: ${key} to ${value}`,
    ip: req.ip || '127.0.0.1',
    device: req.headers['user-agent'] || 'Unknown'
  });

  return success(res, 'Global settings modified successfully', setting);
});

// Phase 24: Retrieve Audit Logs
exports.getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find({})
    .populate('adminId', 'name email')
    .sort({ createdAt: -1 })
    .limit(100);
  return success(res, 'Audit logs retrieved', logs);
});

// CRUD for Plans
exports.createPlan = asyncHandler(async (req, res) => {
  const plan = await Plan.create(req.body);
  return success(res, 'Subscription Plan created', plan, 201);
});
exports.listPlans = asyncHandler(async (req, res) => {
  const plans = await Plan.find({});
  return success(res, 'Subscription Plans fetched', plans);
});

// CRUD for Coupons
exports.createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  return success(res, 'Promo Coupon Campaign created', coupon, 201);
});
exports.listCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find({});
  return success(res, 'Coupons fetched', coupons);
});

// CRUD for Popups
exports.createPopup = asyncHandler(async (req, res) => {
  const popup = await PopupCampaign.create(req.body);
  return success(res, 'Popup Campaign created', popup, 201);
});
exports.listPopups = asyncHandler(async (req, res) => {
  const popups = await PopupCampaign.find({});
  return success(res, 'Popup Campaigns fetched', popups);
});

// User Plan Purchase and Activation Flow (offline verification)
exports.purchasePlanOffline = asyncHandler(async (req, res) => {
  const { planId, activationMode, screenshotUrl, transactionId } = req.body;
  const plan = await Plan.findById(planId);
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });

  // Create active UserPlan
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
    // Deduct points
    const user = await User.findById(req.user.id);
    user.referralPointsWallet.availablePoints = Math.max(0, user.referralPointsWallet.availablePoints - plan.referralRequired);
    user.referralPointsWallet.usedPoints += plan.referralRequired;
    // Calculate level based on lifetime referral count
    const points = user.referralPointsWallet.lifetimePoints;
    if (points >= 1000) user.referralLevel = 'Platinum';
    else if (points >= 500) user.referralLevel = 'Gold';
    else if (points >= 100) user.referralLevel = 'Silver';
    else user.referralLevel = 'Bronze';
    await user.save();
  }

  return success(res, 'Plan purchase request submitted successfully', userPlan);
});

// List User Plans
exports.getUserPlans = asyncHandler(async (req, res) => {
  const userPlans = await UserPlan.find({ userId: req.user.id }).populate('planId');
  return success(res, 'User active plans fetched', userPlans);
});
