const SaleListing = require('../models/sale-listing.model');
const UserFeature = require('../models/user-feature.model');
const { activeFeatureQuery } = require('../utils/featureAccess');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

async function saleLimit(userId) {
  const unlocks = await UserFeature.find({
    ...activeFeatureQuery(userId, 'sale_listing', 'car_sell'),
    listingLimitGranted: { $gt: 0 }
  });
  return unlocks.reduce((sum, item) => sum + (item.listingLimitGranted || 0), 0);
}

exports.create = asyncHandler(async (req, res) => {
  const limit = await saleLimit(req.user.id);
  const activeCount = await SaleListing.countDocuments({ sellerId: req.user.id, status: 'active' });
  if (activeCount >= limit) {
    return res.status(400).json({ success: false, message: `Unlock sale listing slot first. Active limit: ${limit}` });
  }
  const listing = await SaleListing.create({ ...req.body, sellerId: req.user.id });
  return success(res, 'Sale listing published', listing, 201);
});

exports.list = asyncHandler(async (req, res) => {
  const filter = { status: req.query.status || 'active' };
  ['city', 'district', 'brand'].forEach((key) => {
    if (req.query[key]) filter[key] = req.query[key];
  });
  const listings = await SaleListing.find(filter).populate('sellerId', 'name mobile isAadhaarVerified').sort({ createdAt: -1 });
  return success(res, 'Sale listings fetched', listings);
});

exports.mine = asyncHandler(async (req, res) => {
  const listings = await SaleListing.find({ sellerId: req.user.id }).sort({ createdAt: -1 });
  return success(res, 'My sale listings fetched', listings);
});

exports.markSold = asyncHandler(async (req, res) => {
  const listing = await SaleListing.findById(req.params.id);
  if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
  if (String(listing.sellerId) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  listing.status = 'sold_out';
  await listing.save();
  return success(res, 'Listing marked sold out', listing);
});
