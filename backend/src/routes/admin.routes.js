const router = require('express').Router();
const businesses = require('../controllers/business.controller');
const Booking = require('../models/booking.model');
const Dispute = require('../models/dispute.model');
const Feature = require('../models/feature.model');
const Journey = require('../models/journey.model');
const Rule = require('../models/rule.model');
const SaleListing = require('../models/sale-listing.model');
const TransportRequest = require('../models/transport-request.model');
const partners = require('../controllers/partner.controller');
const users = require('../controllers/user.controller');
const vehicles = require('../controllers/vehicle.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.use(auth, roles('admin'));
router.get('/users', users.list);
router.get('/partners', partners.list);
router.get('/businesses', businesses.list);
router.get('/vehicles', vehicles.list);
router.get('/features', async (_req, res, next) => {
  try {
    const features = await Feature.find({}).sort({ createdAt: -1 });
    return res.json({ success: true, message: 'Features fetched', data: features });
  } catch (err) {
    return next(err);
  }
});
router.get('/rules', async (_req, res, next) => {
  try {
    const rules = await Rule.find({}).sort({ createdAt: -1 });
    return res.json({ success: true, message: 'Rules fetched', data: rules });
  } catch (err) {
    return next(err);
  }
});
router.get('/bookings', async (_req, res, next) => {
  try {
    const bookings = await Booking.find({}).populate('customerId ownerId vehicleId').sort({ createdAt: -1 });
    return res.json({ success: true, message: 'Bookings fetched', data: bookings });
  } catch (err) {
    return next(err);
  }
});
router.get('/journeys', async (_req, res, next) => {
  try {
    const journeys = await Journey.find({}).populate('bookingId customerId ownerId vehicleId').sort({ createdAt: -1 });
    return res.json({ success: true, message: 'Journeys fetched', data: journeys });
  } catch (err) {
    return next(err);
  }
});
router.get('/disputes', async (_req, res, next) => {
  try {
    const disputes = await Dispute.find({}).populate('bookingId journeyId ownerId customerId vehicleId raisedBy raisedAgainst').sort({ createdAt: -1 });
    return res.json({ success: true, message: 'Disputes fetched', data: disputes });
  } catch (err) {
    return next(err);
  }
});
router.get('/transport-requests', async (_req, res, next) => {
  try {
    const requests = await TransportRequest.find({}).populate('customerId offers.ownerId offers.vehicleId').sort({ createdAt: -1 });
    return res.json({ success: true, message: 'Transport requests fetched', data: requests });
  } catch (err) {
    return next(err);
  }
});
router.get('/sale-listings', async (_req, res, next) => {
  try {
    const listings = await SaleListing.find({}).populate('sellerId vehicleId').sort({ createdAt: -1 });
    return res.json({ success: true, message: 'Sale listings fetched', data: listings });
  } catch (err) {
    return next(err);
  }
});
router.patch('/users/:id/:status', users.updateStatus);

module.exports = router;
