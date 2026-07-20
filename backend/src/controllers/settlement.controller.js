const Booking = require('../models/booking.model');
const Damage = require('../models/damage.model');
const Journey = require('../models/journey.model');
const Settlement = require('../models/settlement.model');
const Vehicle = require('../models/vehicle.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const makeId = require('../utils/id');
const { createPdfDocument } = require('../services/pdf.service');

function recalculate(settlement) {
  const charges = settlement.baseRent + settlement.extraKmCharge + settlement.lateCharge + settlement.fuelCharge + settlement.damageCharge + settlement.cleaningCharge + settlement.driverCharge + settlement.platformCommission + settlement.taxAmount;
  const payableBeforeDeposit = Math.max(0, charges - settlement.discount);
  settlement.adjustedFromDeposit = Math.min(settlement.securityDeposit, payableBeforeDeposit);
  settlement.refundAmount = Math.max(0, settlement.securityDeposit - payableBeforeDeposit);
  settlement.finalAmount = Math.max(0, payableBeforeDeposit - settlement.securityDeposit);
}

exports.calculate = asyncHandler(async (req, res) => {
  const journey = await Journey.findById(req.body.journeyId);
  if (!journey) return res.status(404).json({ success: false, message: 'Journey not found', errors: [] });
  if (!journey.endTime) return res.status(400).json({ success: false, message: 'Settlement can generate only after journey end', errors: [] });
  const booking = await Booking.findById(journey.bookingId);
  const vehicle = await Vehicle.findById(journey.vehicleId);
  const extraKm = Math.max(0, (journey.endOdometer || 0) - (journey.startOdometer || 0) - (vehicle?.kmLimit || 0));
  const damageCharge = await Damage.aggregate([
    { $match: { journeyId: journey._id, status: { $in: ['approved', 'closed'] } } },
    { $group: { _id: null, total: { $sum: '$finalCost' } } }
  ]);
  const settlement = await Settlement.create({
    settlementId: makeId('SET'),
    bookingId: journey.bookingId,
    journeyId: journey._id,
    customerId: journey.customerId,
    ownerId: journey.ownerId,
    vehicleId: journey.vehicleId,
    baseRent: booking?.finalAmount || booking?.offerPrice || 0,
    extraKm,
    extraKmCharge: extraKm * (vehicle?.extraKmCharge || 0),
    damageCharge: damageCharge[0]?.total || 0,
    securityDeposit: vehicle?.securityDeposit || 0,
    auditLogs: [{ action: 'calculated', by: req.user.id, at: new Date() }]
  });
  recalculate(settlement);
  await settlement.save();
  return success(res, 'Settlement calculated', settlement, 201);
});

exports.updateCharges = asyncHandler(async (req, res) => {
  const settlement = await Settlement.findById(req.params.id);
  if (!settlement) return res.status(404).json({ success: false, message: 'Settlement not found', errors: [] });
  Object.assign(settlement, req.body);
  settlement.auditLogs.push({ action: 'charges_updated', by: req.user.id, at: new Date(), changes: req.body });
  recalculate(settlement);
  await settlement.save();
  return success(res, 'Settlement charges updated', settlement);
});

exports.transition = asyncHandler(async (req, res) => {
  const statusByAction = { approve: 'approved', accept: 'customer_accepted', reject: 'customer_rejected', complete: 'completed' };
  const settlement = await Settlement.findById(req.params.id);
  if (!settlement) return res.status(404).json({ success: false, message: 'Settlement not found', errors: [] });
  settlement.status = statusByAction[req.params.action];
  settlement.auditLogs.push({ action: req.params.action, by: req.user.id, at: new Date(), note: req.body.note });
  await settlement.save();
  return success(res, 'Settlement updated', settlement);
});

exports.report = asyncHandler(async (req, res) => {
  const settlement = await Settlement.findById(req.params.id).populate('bookingId journeyId customerId ownerId vehicleId');
  if (!settlement) return res.status(404).json({ success: false, message: 'Settlement not found', errors: [] });
  return success(res, 'Settlement PDF generated', createPdfDocument('settlement-report', settlement.settlementId, settlement));
});
