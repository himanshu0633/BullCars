const Inspection = require('../models/inspection.model');
const Journey = require('../models/journey.model');
const Booking = require('../models/booking.model');
const Vehicle = require('../models/vehicle.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const makeId = require('../utils/id');
const { createPdfDocument } = require('../services/pdf.service');
const disputeTicket = require('../services/dispute-ticket.service');
const trustScore = require('../services/trust-score.service');

exports.create = asyncHandler(async (req, res) => {
  const journey = await Journey.findById(req.body.journeyId);
  if (!journey) return res.status(404).json({ success: false, message: 'Journey not found', errors: [] });
  const inspection = await Inspection.create({
    ...req.body,
    inspectionId: makeId('INS'),
    bookingId: journey.bookingId,
    vehicleId: journey.vehicleId,
    ownerId: journey.ownerId,
    customerId: journey.customerId,
    performedBy: req.user.id
  });
  return success(res, 'Inspection created', inspection, 201);
});

exports.updateChecklist = asyncHandler(async (req, res) => {
  const inspection = await Inspection.findByIdAndUpdate(req.params.id, { checklist: req.body.checklist || req.body }, { new: true });
  if (!inspection) return res.status(404).json({ success: false, message: 'Inspection not found', errors: [] });
  return success(res, 'Inspection checklist updated', inspection);
});

exports.uploadMedia = asyncHandler(async (req, res) => {
  const field = req.params.type === 'videos' ? 'videos' : 'images';
  const inspection = await Inspection.findById(req.params.id);
  if (!inspection) return res.status(404).json({ success: false, message: 'Inspection not found', errors: [] });
  inspection[field].push(...(req.body.urls || []));
  await inspection.save();
  return success(res, 'Inspection media uploaded', inspection);
});

exports.submit = asyncHandler(async (req, res) => {
  const inspection = await Inspection.findById(req.body.inspectionId || req.params.id);
  if (!inspection) return res.status(404).json({ success: false, message: 'Inspection not found', errors: [] });
  inspection.result = req.body.result || inspection.result;
  inspection.notes = req.body.notes ?? inspection.notes;
  inspection.remarks = req.body.remarks ?? inspection.remarks;
  inspection.status = 'submitted';
  inspection.submittedAt = new Date();
  await inspection.save();
  const journey = await Journey.findById(inspection.journeyId);
  if (journey) {
    journey.inspectionStatus = 'submitted';
    journey.inspectionSubmittedByOwner = true;
    journey.auditLogs.push({ action: 'inspection_submitted', by: req.user.id, at: new Date(), inspectionId: inspection._id });
    await journey.save();
  }
  return success(res, 'Inspection submitted', inspection);
});

exports.customerAccept = asyncHandler(async (req, res) => {
  const inspection = await Inspection.findById(req.body.inspectionId || req.params.id);
  if (!inspection) return res.status(404).json({ success: false, message: 'Inspection not found', errors: [] });
  if (String(inspection.customerId) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Customer must accept inspection', errors: [] });
  inspection.status = 'accepted';
  inspection.acceptedAt = new Date();
  await inspection.save();
  const journey = await Journey.findById(inspection.journeyId);
  if (journey) {
    journey.inspectionStatus = 'accepted';
    journey.inspectionAcceptedByCustomer = true;
    journey.inspectionRejectedByCustomer = false;
    journey.setStatus('completed', req.user.id, 'Customer accepted inspection');
    journey.liveTrackingEnabled = false;
    journey.auditLogs.push({ action: 'inspection_accepted_by_customer', by: req.user.id, at: new Date(), inspectionId: inspection._id });
    await journey.save();
    await Booking.findByIdAndUpdate(journey.bookingId, { status: 'completed' });
    await Vehicle.findByIdAndUpdate(journey.vehicleId, { status: 'active' });
    await trustScore.calculate('customer', journey.customerId);
    await trustScore.calculate('owner', journey.ownerId);
    await trustScore.calculate('vehicle', journey.vehicleId);
  }
  return success(res, 'Inspection accepted and journey completed', inspection);
});

exports.customerReject = asyncHandler(async (req, res) => {
  const inspection = await Inspection.findById(req.body.inspectionId || req.params.id);
  if (!inspection) return res.status(404).json({ success: false, message: 'Inspection not found', errors: [] });
  if (String(inspection.customerId) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Customer must reject inspection', errors: [] });
  inspection.status = 'rejected';
  inspection.rejectedAt = new Date();
  inspection.remarks = req.body.remarks || inspection.remarks;
  await inspection.save();
  const journey = await Journey.findById(inspection.journeyId);
  let dispute = null;
  if (journey) {
    journey.inspectionStatus = 'rejected';
    journey.inspectionRejectedByCustomer = true;
    journey.setStatus('disputed', req.user.id, 'Customer rejected inspection');
    journey.auditLogs.push({ action: 'inspection_rejected_by_customer', by: req.user.id, at: new Date(), inspectionId: inspection._id, remarks: req.body.remarks });
    await journey.save();
    dispute = await disputeTicket.createTicket({
      journey,
      raisedBy: req.user.id,
      raisedAgainst: journey.ownerId,
      reason: 'inspection_rejected',
      description: req.body.remarks || 'Customer rejected owner inspection report.',
      images: req.body.images || [],
      videos: req.body.videos || [],
      timeline: [{ action: 'inspection_rejected', by: req.user.id, at: new Date(), inspectionId: inspection._id }]
    });
  }
  return success(res, 'Inspection rejected and dispute ticket created', { inspection, dispute });
});

exports.report = asyncHandler(async (req, res) => {
  const inspection = await Inspection.findById(req.params.id).populate('journeyId bookingId vehicleId performedBy');
  if (!inspection) return res.status(404).json({ success: false, message: 'Inspection not found', errors: [] });
  return success(res, 'Inspection report generated', createPdfDocument('inspection-report', inspection.inspectionId, inspection));
});
