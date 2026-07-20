const Referral = require('../models/referral.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

exports.mine = asyncHandler(async (req, res) => {
  const referrals = await Referral.find({ referralBy: req.user.id }).populate('referralUser', 'name mobile email').sort({ createdAt: -1 });
  return success(res, 'Referrals fetched', referrals);
});
