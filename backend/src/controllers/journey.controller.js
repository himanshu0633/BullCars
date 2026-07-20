const Booking = require('../models/booking.model');
const Journey = require('../models/journey.model');
const JourneyLocation = require('../models/journey-location.model');
const Vehicle = require('../models/vehicle.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const makeId = require('../utils/id');
const { createPdfDocument } = require('../services/pdf.service');
const trustScore = require('../services/trust-score.service');
const disputeTicket = require('../services/dispute-ticket.service');

async function findJourney(req) {
  return Journey.findById(req.params.id);
}

async function assertJourneyAccess(journey, user) {
  if (!journey) return { ok: false, status: 404, message: 'Journey not found' };
  const allowed = [journey.customerId, journey.ownerId, journey.driverId].filter(Boolean).map(String);
  if (user.role !== 'admin' && !allowed.includes(user.id)) return { ok: false, status: 403, message: 'Journey access denied' };
  return { ok: true };
}

function timedAssets(urls, userId, label) {
  return (urls || []).map((url) => ({ url, uploadedBy: userId, uploadedAt: new Date(), label }));
}

function pushAudit(journey, action, by, details = {}) {
  journey.auditLogs.push({ action, by, at: new Date(), ...details });
}

async function createJourneyFromBooking(bookingId, req) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw Object.assign(new Error('Booking not found'), { status: 404 });
  if (booking.status !== 'confirmed') throw Object.assign(new Error('Journey can start only after booking is confirmed'), { status: 400 });
  const vehicle = await Vehicle.findById(booking.vehicleId);
  if (!vehicle || vehicle.adminApprovalStatus !== 'approved') throw Object.assign(new Error('Journey cannot start because vehicle is not approved'), { status: 400 });

  let journey = await Journey.findOne({ bookingId: booking._id, status: { $nin: ['closed'] } });
  if (!journey) {
    journey = await Journey.create({
      journeyId: makeId('JRN'),
      bookingId: booking._id,
      customerId: booking.customerId,
      ownerId: booking.ownerId,
      vehicleId: booking.vehicleId,
      driverId: req.body.driverId,
      serviceType: booking.serviceType,
      pickupLocation: booking.pickupLocation,
      dropLocation: booking.dropLocation,
      status: 'ready_to_start',
      statusLogs: [{ from: 'ready_to_start', to: 'ready_to_start', changedBy: req.user.id, note: 'Journey created for dual verification' }]
    });
  }
  return { journey, vehicle };
}

exports.start = asyncHandler(async (req, res) => {
  return exports.requestStart(req, res);
});

exports.requestStart = asyncHandler(async (req, res) => {
  try {
    const { journey, vehicle } = await createJourneyFromBooking(req.body.bookingId, req);
    const access = await assertJourneyAccess(journey, req.user);
    if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
    if (String(journey.customerId) !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Customer must initiate journey start', errors: [] });
    }

    // Check Agreement feature & signing status
    const Agreement = require('../models/agreement.model');
    const { checkAgreementFeature } = require('./agreement.controller');
    const hasAgreementFeature = await checkAgreementFeature(journey.ownerId);
    if (hasAgreementFeature) {
      const agreement = await Agreement.findOne({ bookingId: journey.bookingId });
      if (!agreement || agreement.status !== 'signed') {
        return res.status(400).json({ success: false, message: 'Rental Agreement must be signed via OTP before starting journey.' });
      }
    }

    journey.startOdometer = req.body.startOdometer ?? journey.startOdometer;
    journey.startFuelLevel = req.body.startFuelLevel ?? journey.startFuelLevel;
    journey.customerStartSignature = req.body.customerStartSignature || journey.customerStartSignature;
    journey.accessoriesChecklist = req.body.accessoriesChecklist || journey.accessoriesChecklist;
    
    // Multiple 4-side photos can be sent in startImages
    const images = req.body.startImages || req.body.exteriorImages || [];
    if (images.length) {
      journey.startImageProofs.push(...timedAssets(images, req.user.id, 'start_vehicle'));
    }

    journey.customerStartConfirmed = true;
    journey.setStatus('start_pending', req.user.id, 'Customer submitted start checklist');
    pushAudit(journey, 'customer_start_requested', req.user.id, { startOdometer: journey.startOdometer, startFuelLevel: journey.startFuelLevel });
    await journey.save();
    return success(res, 'Journey start details submitted, waiting for owner approval', journey, 201);
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message, errors: [] });
  }
});

exports.confirmStart = asyncHandler(async (req, res) => {
  const journey = await Journey.findById(req.body.journeyId || req.params.id);
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
  if (String(journey.ownerId) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Owner must approve journey start', errors: [] });
  }
  if (!journey.customerStartConfirmed) {
    return res.status(400).json({ success: false, message: 'Customer has not submitted start checklist details yet', errors: [] });
  }

  journey.ownerStartConfirmed = true;
  journey.ownerStartSignature = req.body.ownerStartSignature || 'Owner Approved';
  journey.startTime = journey.startTime || new Date();
  journey.liveTrackingEnabled = true;
  journey.setStatus('running', req.user.id, 'Owner approved start and journey is now running');
  pushAudit(journey, 'owner_start_confirmed', req.user.id);
  await journey.save();
  await Vehicle.findByIdAndUpdate(journey.vehicleId, { status: 'booked' });
  return success(res, 'Journey approved by owner and is now running', journey);
});

exports.updateMedia = asyncHandler(async (req, res) => {
  const journey = await findJourney(req);
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
  const fieldMap = {
    'start-images': 'startImages',
    'start-videos': 'startVideos',
    'end-images': 'endImages',
    'end-videos': 'endVideos'
  };
  const field = fieldMap[req.params.type];
  if (!field) return res.status(400).json({ success: false, message: 'Invalid media type', errors: [] });
  journey[field].push(...(req.body.urls || req.body[field] || []));
  await journey.save();
  return success(res, 'Journey media uploaded', journey);
});

exports.updateMetric = asyncHandler(async (req, res) => {
  const journey = await findJourney(req);
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
  const fieldMap = {
    'start-km': 'startOdometer',
    'start-fuel': 'startFuelLevel',
    'end-km': 'endOdometer',
    'end-fuel': 'endFuelLevel'
  };
  const field = fieldMap[req.params.type];
  if (!field) return res.status(400).json({ success: false, message: 'Invalid journey metric', errors: [] });
  journey[field] = req.body.value;
  await journey.save();
  return success(res, 'Journey metric saved', journey);
});

exports.verifyOtp = asyncHandler(async (req, res) => {
  const journey = await findJourney(req);
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
  if (!req.body.otp) return res.status(400).json({ success: false, message: 'OTP is required', errors: [] });
  journey.otpVerified = true;
  journey.setStatus('running', req.user.id, 'Start OTP verified');
  await journey.save();
  return success(res, 'Start OTP verified', journey);
});

exports.end = asyncHandler(async (req, res) => {
  return exports.requestEnd(req, res);
});

exports.requestEnd = asyncHandler(async (req, res) => {
  const journey = await findJourney(req);
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
  if (journey.status !== 'running') {
    return res.status(400).json({ success: false, message: 'Journey can end only while running', errors: [] });
  }
  if (String(journey.customerId) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Customer must initiate journey return', errors: [] });
  }

  journey.endOdometer = req.body.endOdometer ?? journey.endOdometer;
  journey.endFuelLevel = req.body.endFuelLevel ?? journey.endFuelLevel;
  journey.customerEndSignature = req.body.customerEndSignature || journey.customerEndSignature;
  
  const images = req.body.endImages || req.body.returnImages || [];
  if (images.length) {
    journey.endImageProofs.push(...timedAssets(images, req.user.id, 'return_vehicle'));
  }

  journey.customerEndConfirmed = true;
  journey.setStatus('end_pending', req.user.id, 'Customer submitted return checklist');
  pushAudit(journey, 'customer_end_requested', req.user.id, { endOdometer: journey.endOdometer, endFuelLevel: journey.endFuelLevel });
  await journey.save();
  return success(res, 'Journey return details submitted, waiting for owner approval', journey);
});

exports.confirmEnd = asyncHandler(async (req, res) => {
  const journey = await Journey.findById(req.body.journeyId || req.params.id);
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
  if (String(journey.ownerId) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Owner must approve journey end', errors: [] });
  }
  if (!journey.customerEndConfirmed) {
    return res.status(400).json({ success: false, message: 'Customer has not submitted return checklist details yet', errors: [] });
  }

  journey.ownerEndConfirmed = true;
  journey.ownerEndSignature = req.body.ownerEndSignature || 'Owner Approved End';
  journey.endTime = journey.endTime || new Date();
  journey.liveTrackingEnabled = false;
  journey.inspectionStatus = 'accepted'; // Auto accept inspection to directly complete
  journey.setStatus('completed', req.user.id, 'Owner approved return and completed journey');
  pushAudit(journey, 'owner_end_confirmed', req.user.id);
  
  await journey.save();
  await Booking.findByIdAndUpdate(journey.bookingId, { status: 'completed' });
  await Vehicle.findByIdAndUpdate(journey.vehicleId, { status: 'active' });
  
  // Recalculate trust scores
  await trustScore.calculate('customer', journey.customerId);
  await trustScore.calculate('owner', journey.ownerId);
  await trustScore.calculate('vehicle', journey.vehicleId);

  return success(res, 'Journey return approved by owner and completed successfully', journey);
});

exports.complete = asyncHandler(async (req, res) => {
  const journey = await findJourney(req);
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
  if (journey.inspectionStatus !== 'accepted') return res.status(400).json({ success: false, message: 'Customer must accept inspection before journey completion', errors: [] });
  journey.setStatus('completed', req.user.id, 'Journey completed');
  journey.liveTrackingEnabled = false;
  await journey.save();
  await Booking.findByIdAndUpdate(journey.bookingId, { status: 'completed' });
  await Vehicle.findByIdAndUpdate(journey.vehicleId, { status: 'active' });
  await trustScore.calculate('customer', journey.customerId);
  await trustScore.calculate('owner', journey.ownerId);
  await trustScore.calculate('vehicle', journey.vehicleId);
  return success(res, 'Journey completed', journey);
});

exports.addLocation = asyncHandler(async (req, res) => {
  const journey = await Journey.findById(req.params.id || req.body.journeyId);
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
  if (journey.status !== 'running' || !journey.liveTrackingEnabled) return res.status(400).json({ success: false, message: 'Live tracking is enabled only while journey is running', errors: [] });
  const location = await JourneyLocation.create({
    journeyId: journey._id,
    bookingId: journey.bookingId,
    vehicleId: journey.vehicleId,
    source: req.body.source || journey.trackingSource,
    latitude: req.body.latitude,
    longitude: req.body.longitude,
    speed: req.body.speed,
    heading: req.body.heading,
    distanceTravelled: req.body.distanceTravelled,
    recordedBy: req.user.id,
    recordedAt: req.body.timestamp || new Date()
  });
  return success(res, 'Journey location stored', location, 201);
});

exports.locationHistory = asyncHandler(async (req, res) => {
  const journey = await Journey.findById(req.params.id);
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
  const isOwner = String(journey.ownerId) === req.user.id;
  const isCustomer = String(journey.customerId) === req.user.id;
  if (req.user.role !== 'admin' && !isOwner && !isCustomer) return res.status(403).json({ success: false, message: 'Location access denied', errors: [] });
  const locations = await JourneyLocation.find({ journeyId: journey._id }).sort({ recordedAt: 1 });
  return success(res, 'Journey location history fetched', locations);
});

exports.createMissingStepDispute = asyncHandler(async (req, res) => {
  const journey = await Journey.findById(req.params.id);
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });

  const reasonMap = {
    owner_start: { flag: 'ownerStartConfirmed', reason: 'owner_start_missing', against: journey.ownerId },
    customer_start: { flag: 'customerStartConfirmed', reason: 'customer_start_missing', against: journey.customerId },
    owner_end: { flag: 'ownerEndConfirmed', reason: 'owner_end_missing', against: journey.ownerId },
    customer_end: { flag: 'customerEndConfirmed', reason: 'customer_end_missing', against: journey.customerId }
  };
  const config = reasonMap[req.body.step];
  if (!config) return res.status(400).json({ success: false, message: 'Invalid missing step', errors: [] });
  if (journey[config.flag]) return res.status(400).json({ success: false, message: 'Step is already confirmed', errors: [] });

  const dispute = await disputeTicket.createTicket({
    journey,
    raisedBy: req.user.id,
    raisedAgainst: config.against,
    reason: config.reason,
    description: req.body.description || `${req.body.step} confirmation is missing.`,
    timeline: [{ action: 'missing_step_detected', step: req.body.step, by: req.user.id, at: new Date() }]
  });
  journey.setStatus('disputed', req.user.id, `Missing step dispute created: ${req.body.step}`);
  pushAudit(journey, 'missing_step_dispute_created', req.user.id, { step: req.body.step, ticketId: dispute.ticketId });
  await journey.save();
  return success(res, 'Missing-step dispute ticket created', dispute, 201);
});

exports.report = asyncHandler(async (req, res) => {
  const journey = await Journey.findById(req.params.id).populate('bookingId customerId ownerId vehicleId');
  const access = await assertJourneyAccess(journey, req.user);
  if (!access.ok) return res.status(access.status).json({ success: false, message: access.message, errors: [] });
  return success(res, 'Journey report generated', createPdfDocument('journey-report', journey.journeyId, journey));
});
