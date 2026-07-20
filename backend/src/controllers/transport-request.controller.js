const { v4: uuid } = require('uuid');
const TransportRequest = require('../models/transport-request.model');
const Vehicle = require('../models/vehicle.model');
const { hasActiveFeature, requireActiveFeature } = require('../utils/featureAccess');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

exports.create = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (!payload.returnDate) delete payload.returnDate;
  const request = await TransportRequest.create({
    ...payload,
    customerId: req.user.id,
    requestId: `TR-${uuid().slice(0, 8).toUpperCase()}`
  });
  return success(res, 'Request created. Owners can now send offers.', request, 201);
});

exports.list = asyncHandler(async (req, res) => {
  const filter = {};
  ['serviceType', 'status'].forEach((key) => {
    if (req.query[key]) filter[key] = req.query[key];
  });
  const requests = await TransportRequest.find(filter)
    .populate('customerId', 'name mobile isAadhaarVerified')
    .populate('offers.ownerId', 'name mobile isAadhaarVerified')
    .populate('offers.vehicleId')
    .sort({ createdAt: -1 });
  return success(res, 'Requests fetched', requests);
});

exports.mine = asyncHandler(async (req, res) => {
  const requests = await TransportRequest.find({
    $or: [{ customerId: req.user.id }, { 'offers.ownerId': req.user.id }]
  })
    .populate('customerId', 'name mobile')
    .populate('offers.ownerId', 'name mobile')
    .populate('offers.vehicleId')
    .sort({ createdAt: -1 });
  return success(res, 'My requests fetched', requests);
});

exports.createOffer = asyncHandler(async (req, res) => {
  const request = await TransportRequest.findById(req.params.id);
  if (!request || request.status !== 'open') {
    return res.status(404).json({ success: false, message: 'Open request not found' });
  }
  if (String(request.customerId) === req.user.id) {
    return res.status(400).json({ success: false, message: 'Customer cannot offer on own request' });
  }
  if (req.user.role !== 'admin') {
    await requireActiveFeature(req.user.id, 'booking_leads', 'Unlock Cab & Transport Lead Credits before sending offers.');
  }
  if (req.body.vehicleId) {
    const vehicle = await Vehicle.findById(req.body.vehicleId);
    if (!vehicle || String(vehicle.ownerId) !== req.user.id || vehicle.adminApprovalStatus !== 'approved') {
      return res.status(400).json({ success: false, message: 'Approved own vehicle required for this offer' });
    }
  }
  request.offers.push({
    ownerId: req.user.id,
    vehicleId: req.body.vehicleId,
    amount: req.body.amount,
    tokenAmount: req.body.tokenAmount,
    features: req.body.features || [],
    note: req.body.note
  });
  await request.save();
  return success(res, 'Offer sent to customer', request, 201);
});

exports.acceptOffer = asyncHandler(async (req, res) => {
  const request = await TransportRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
  if (String(request.customerId) !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Only customer can select offer' });
  }
  const offer = request.offers.id(req.params.offerId);
  if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });
  request.offers.forEach((item) => {
    item.status = String(item._id) === String(offer._id) ? 'accepted' : 'rejected';
  });
  request.status = 'offer_selected';
  request.selectedOfferId = offer._id;
  await request.save();
  return success(res, 'Offer selected. Owner contact is now visible.', request);
});

exports.close = asyncHandler(async (req, res) => {
  const request = await TransportRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
  if (String(request.customerId) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  request.status = req.body.status || 'closed';
  request.closeReason = req.body.closeReason;
  await request.save();
  return success(res, 'Request closed', request);
});

exports.competitorOffers = asyncHandler(async (req, res) => {
  const allowed = await hasActiveFeature(req.user.id, 'competitor_offer_access');
  if (!allowed) {
    return res.status(400).json({ success: false, message: 'Unlock Competing Owner Offers to view market prices.' });
  }
  const request = await TransportRequest.findById(req.params.id)
    .populate('offers.ownerId', 'name isAadhaarVerified')
    .populate('offers.vehicleId', 'brand model registrationNumber');
  if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
  return success(res, 'Competing offers fetched', request.offers);
});
