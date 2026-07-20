const Partner = require('../models/partner.model');
const User = require('../models/user.model');
const { vehicleLimit } = require('../services/rules.service');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

exports.apply = asyncHandler(async (req, res) => {
  const active = await Partner.findOne({ userId: req.user.id, approvalStatus: { $in: ['pending', 'approved'] } });
  if (active) return res.status(400).json({ success: false, message: 'Partner application already exists', errors: [] });
  const target = req.body.partnerType === 'driver_partner' ? 'driver_partner' : 'personal_partner';
  const limit = await vehicleLimit(req.user.id, target);
  const application = await Partner.create({ ...req.body, userId: req.user.id, vehicleAllowedLimit: limit });
  await User.findByIdAndUpdate(req.user.id, { partnerStatus: 'pending' });
  return success(res, 'Partner application submitted', application, 201);
});

exports.list = asyncHandler(async (req, res) => {
  const filter = { ...req.query };
  if (filter.district) {
    const users = await User.find({ district: filter.district }).select('_id');
    filter.userId = { $in: users.map((u) => u._id) };
    delete filter.district;
  }
  const partners = await Partner.find(filter).populate('userId', 'name mobile email district city partnerStatus').sort({ createdAt: -1 });
  return success(res, 'Partners fetched', partners);
});

exports.approve = asyncHandler(async (req, res) => {
  const application = await Partner.findByIdAndUpdate(
    req.params.id,
    {
      approvalStatus: req.body.approvalStatus,
      adminNotes: req.body.adminNotes,
      vehicleAllowedLimit: req.body.vehicleAllowedLimit
    },
    { new: true }
  );
  await User.findByIdAndUpdate(application.userId, {
    partnerStatus: req.body.approvalStatus,
    isPartner: req.body.approvalStatus === 'approved',
    role: req.body.approvalStatus === 'approved' ? 'partner' : 'customer'
  });
  return success(res, `Partner ${req.body.approvalStatus}`, application);
});
