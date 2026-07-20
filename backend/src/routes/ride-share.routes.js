const router = require('express').Router();
const rideShares = require('../controllers/ride-share.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.post('/posts', auth, rideShares.createPost);
router.get('/posts', rideShares.searchPosts);
router.get('/mine', auth, rideShares.mine);
router.post('/bookings', auth, rideShares.createBooking);
router.patch('/bookings/:bookingId/status', auth, rideShares.updateBookingStatus);
router.post('/posts/:rideId/start', auth, rideShares.startRide);
router.patch('/bookings/:bookingId/pickup', auth, rideShares.updatePickupStatus);
router.post('/posts/:rideId/end', auth, rideShares.endRide);
router.post('/bookings/:bookingId/complete', auth, rideShares.completeBooking);
router.post('/bookings/:bookingId/force-complete', auth, roles('admin'), rideShares.forceCompleteBooking);

module.exports = router;
