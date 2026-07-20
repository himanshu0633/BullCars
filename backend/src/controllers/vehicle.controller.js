const Business = require('../models/business.model');
const Partner = require('../models/partner.model');
const Vehicle = require('../models/vehicle.model');
const UserFeature = require('../models/user-feature.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

async function ensureLimit(userId, body) {
  const serviceType = Array.isArray(body.serviceTypes) ? body.serviceTypes[0] : undefined;
  const activeFeatures = await UserFeature.find({
    userId,
    isActive: true,
    vehicleLimitGranted: { $gt: 0 },
    ...(serviceType ? { appliesTo: { $in: [serviceType, 'all'] } } : {}),
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }]
  });
  const purchasedLimit = activeFeatures.reduce((sum, f) => sum + (f.vehicleLimitGranted || 0), 0);

  if (body.ownerType === 'personal_partner') {
    const partner = await Partner.findOne({ userId, approvalStatus: 'approved' }).sort({ createdAt: -1 });
    if (!partner) throw Object.assign(new Error('Approved partner account required'), { status: 400 });
    const count = await Vehicle.countDocuments({ ownerId: userId, ownerType: 'personal_partner', status: { $ne: 'rejected' } });
    const allowedLimit = (partner.vehicleAllowedLimit || 0) + purchasedLimit;
    if (count >= allowedLimit) throw Object.assign(new Error(`Personal partner vehicle limit reached (${allowedLimit} allowed)`), { status: 400 });
    return;
  }
  const business = await Business.findById(body.businessId);
  if (!business || business.approvalStatus !== 'approved') throw Object.assign(new Error('Approved business required'), { status: 400 });
  const count = await Vehicle.countDocuments({ businessId: body.businessId, status: { $ne: 'rejected' } });
  const allowedLimit = (business.vehicleLimit || 0) + purchasedLimit;
  if (count >= allowedLimit) throw Object.assign(new Error(`Business vehicle limit reached (${allowedLimit} allowed)`), { status: 400 });
}

exports.create = asyncHandler(async (req, res) => {
  await ensureLimit(req.user.id, req.body);
  const vehicle = await Vehicle.create({ ...req.body, ownerId: req.user.id, status: 'pending', adminApprovalStatus: 'pending' });
  return success(res, 'Vehicle submitted for approval', vehicle, 201);
});

exports.search = asyncHandler(async (req, res) => {
  const filter = { adminApprovalStatus: 'approved', status: { $in: ['approved', 'active'] } };
  ['state', 'district', 'city', 'vehicleType'].forEach((key) => {
    if (req.query[key]) filter[key] = req.query[key];
  });
  if (req.query.serviceType) filter.serviceTypes = req.query.serviceType;
  const vehicles = await Vehicle.find(filter).populate('ownerId', 'name mobile district city').sort({ createdAt: -1 });
  return success(res, 'Vehicles fetched', vehicles);
});

exports.list = asyncHandler(async (req, res) => {
  const vehicles = await Vehicle.find(req.query).populate('ownerId', 'name mobile district city').sort({ createdAt: -1 });
  return success(res, 'Vehicles fetched', vehicles);
});

exports.approve = asyncHandler(async (req, res) => {
  const status = req.params.status === 'approved' ? 'approved' : 'rejected';
  const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, { adminApprovalStatus: req.params.status, status }, { new: true });
  return success(res, `Vehicle ${req.params.status}`, vehicle);
});

exports.updateDents = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) {
    return res.status(404).json({ success: false, message: 'Vehicle not found' });
  }
  // Allow owner or admin to update dents
  if (String(vehicle.ownerId) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  vehicle.preExistingDents = req.body.dents || [];
  await vehicle.save();
  return success(res, 'Vehicle pre-existing dents updated successfully', vehicle);
});
