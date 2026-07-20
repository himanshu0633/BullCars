const Damage = require('../models/damage.model');
const Journey = require('../models/journey.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const makeId = require('../utils/id');
const { createPdfDocument } = require('../services/pdf.service');
const disputeTicket = require('../services/dispute-ticket.service');

exports.create = asyncHandler(async (req, res) => {
  const journey = await Journey.findById(req.body.journeyId);
  if (!journey) return res.status(404).json({ success: false, message: 'Journey not found', errors: [] });
  const damage = await Damage.create({
    ...req.body,
    damageId: makeId('DMG'),
    bookingId: journey.bookingId,
    vehicleId: journey.vehicleId,
    customerId: journey.customerId,
    ownerId: journey.ownerId
  });
  const dispute = await disputeTicket.createTicket({
    journey,
    raisedBy: req.user.id,
    raisedAgainst: journey.customerId,
    reason: 'damage',
    description: `Owner reported damage: ${damage.title}`,
    images: req.body.images || [],
    videos: req.body.videos || [],
    timeline: [{ action: 'damage_reported', by: req.user.id, at: new Date(), damageId: damage._id }]
  });
  journey.setStatus('disputed', req.user.id, 'Damage report created dispute ticket');
  journey.auditLogs.push({ action: 'damage_dispute_created', by: req.user.id, at: new Date(), damageId: damage._id, ticketId: dispute.ticketId });
  await journey.save();
  return success(res, 'Damage report created and dispute ticket opened', { damage, dispute }, 201);
});

exports.updateCost = asyncHandler(async (req, res) => {
  const damage = await Damage.findByIdAndUpdate(req.params.id, { estimatedCost: req.body.estimatedCost, finalCost: req.body.finalCost }, { new: true });
  if (!damage) return res.status(404).json({ success: false, message: 'Damage case not found', errors: [] });
  return success(res, 'Damage cost updated', damage);
});

exports.uploadProof = asyncHandler(async (req, res) => {
  const damage = await Damage.findById(req.params.id);
  if (!damage) return res.status(404).json({ success: false, message: 'Damage case not found', errors: [] });
  damage.images.push(...(req.body.images || []));
  damage.videos.push(...(req.body.videos || []));
  await damage.save();
  return success(res, 'Damage proof uploaded', damage);
});

exports.customerDecision = asyncHandler(async (req, res) => {
  const status = req.params.action === 'accept' ? 'accepted' : 'rejected';
  const update = { customerApprovalStatus: status };
  if (status === 'rejected') update.disputeStatus = 'open';
  const damage = await Damage.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!damage) return res.status(404).json({ success: false, message: 'Damage case not found', errors: [] });
  return success(res, `Damage ${status}`, damage);
});

exports.adminReview = asyncHandler(async (req, res) => {
  const damage = await Damage.findByIdAndUpdate(req.params.id, {
    adminApprovalStatus: req.body.adminApprovalStatus,
    status: req.body.adminApprovalStatus === 'approved' ? 'approved' : 'rejected'
  }, { new: true });
  if (!damage) return res.status(404).json({ success: false, message: 'Damage case not found', errors: [] });
  return success(res, 'Damage reviewed by admin', damage);
});

exports.close = asyncHandler(async (req, res) => {
  const damage = await Damage.findByIdAndUpdate(req.params.id, { status: 'closed', disputeStatus: 'resolved' }, { new: true });
  if (!damage) return res.status(404).json({ success: false, message: 'Damage case not found', errors: [] });
  return success(res, 'Damage case closed', damage);
});

exports.report = asyncHandler(async (req, res) => {
  const damage = await Damage.findById(req.params.id).populate('bookingId journeyId vehicleId customerId ownerId');
  if (!damage) return res.status(404).json({ success: false, message: 'Damage case not found', errors: [] });
  return success(res, 'Damage report generated', createPdfDocument('damage-report', damage.damageId, damage));
});
