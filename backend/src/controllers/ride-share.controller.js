const RideSharePost = require('../models/ride-share-post.model');
const RideShareBooking = require('../models/ride-share-booking.model');
const User = require('../models/user.model');
const Vehicle = require('../models/vehicle.model');
const { isUserBlockedByActiveTransactions } = require('../utils/activeBlock');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

// Create a ride post
exports.createPost = asyncHandler(async (req, res) => {
  const isBlocked = await isUserBlockedByActiveTransactions(req.user.id);
  if (isBlocked) {
    return res.status(400).json({
      success: false,
      message: 'You have an active self-drive booking/journey or ride-share. Please complete it first.'
    });
  }

  const { vehicleId, stops, seatsAvailable, bookingMode, startTime, amenities, verificationCriteria, driverDetails } = req.body;
  if (!vehicleId || !stops || !stops.length || !seatsAvailable || !startTime || !driverDetails) {
    return res.status(400).json({ success: false, message: 'Required fields are missing' });
  }

  const vehicle = await Vehicle.findById(vehicleId);
  if (!vehicle || vehicle.adminApprovalStatus !== 'approved') {
    return res.status(400).json({ success: false, message: 'Approved vehicle required to post a ride share.' });
  }

  // Auto calculate order and fare from start if not provided
  let cumulativeFare = 0;
  const processedStops = stops.map((stop, idx) => {
    cumulativeFare += stop.fareFromPrevious || 0;
    return {
      name: stop.name,
      fareFromPrevious: stop.fareFromPrevious || 0,
      fareFromStart: cumulativeFare,
      order: idx
    };
  });

  // Resolve driver details
  let driverName = driverDetails.name;
  let driverMobile = driverDetails.mobile;
  if (driverDetails.isSelf) {
    const user = await User.findById(req.user.id);
    driverName = user.name;
    driverMobile = user.mobile;
  } else {
    // If mobile belongs to a registered user, fetch name
    const existingUser = await User.findOne({ mobile: driverDetails.mobile });
    if (existingUser) {
      driverName = existingUser.name;
    }
  }

  const post = await RideSharePost.create({
    ownerId: req.user.id,
    vehicleId,
    stops: processedStops,
    seatsAvailable,
    totalSeats: seatsAvailable,
    bookingMode: bookingMode || 'auto_confirm',
    startTime,
    amenities: amenities || [],
    verificationCriteria: verificationCriteria || { minVerifiedUsers: 0, maxUnverifiedUsers: 99 },
    driverDetails: {
      name: driverName,
      mobile: driverMobile,
      isSelf: driverDetails.isSelf === true
    }
  });

  return success(res, 'Ride share posted successfully', post, 201);
});

// Search active ride posts
exports.searchPosts = asyncHandler(async (req, res) => {
  const { pickupStop, dropStop } = req.query;
  const posts = await RideSharePost.find({ status: 'pending' })
    .populate('ownerId', 'name mobile isAadhaarVerified')
    .populate('vehicleId')
    .sort({ startTime: 1 });

  // Filter posts that contain both stops and in the correct order
  const filtered = posts.filter((post) => {
    if (!pickupStop || !dropStop) return true;
    const pIdx = post.stops.findIndex((s) => s.name.toLowerCase() === pickupStop.toLowerCase());
    const dIdx = post.stops.findIndex((s) => s.name.toLowerCase() === dropStop.toLowerCase());
    return pIdx !== -1 && dIdx !== -1 && pIdx < dIdx;
  });

  return success(res, 'Ride posts fetched successfully', filtered);
});

// Book seat(s)
exports.createBooking = asyncHandler(async (req, res) => {
  const isBlocked = await isUserBlockedByActiveTransactions(req.user.id);
  if (isBlocked) {
    return res.status(400).json({
      success: false,
      message: 'You have an active booking/journey or ride-share. Please complete it first.'
    });
  }

  const { rideId, passengerDetails, pickupStop, dropStop, seatsBooked } = req.body;
  if (!rideId || !passengerDetails || !pickupStop || !dropStop || !seatsBooked) {
    return res.status(400).json({ success: false, message: 'Required fields are missing' });
  }

  const ride = await RideSharePost.findById(rideId);
  if (!ride || ride.status !== 'pending') {
    return res.status(404).json({ success: false, message: 'Active ride post not found' });
  }

  if (ride.seatsAvailable < seatsBooked) {
    return res.status(400).json({ success: false, message: 'Not enough seats available' });
  }

  // Verify verification criteria if applicable
  const customer = await User.findById(req.user.id);
  const isCustomerVerified = customer.isAadhaarVerified === true;
  if (ride.verificationCriteria?.minVerifiedUsers > 0 && !isCustomerVerified) {
    // If post requires verified riders and user isn't verified
    return res.status(400).json({
      success: false,
      message: 'This ride requires Aadhaar verified users. Please verify your Aadhaar first.'
    });
  }

  // Calculate fare by stop orders
  const pStop = ride.stops.find((s) => s.name.toLowerCase() === pickupStop.toLowerCase());
  const dStop = ride.stops.find((s) => s.name.toLowerCase() === dropStop.toLowerCase());
  if (!pStop || !dStop || pStop.order >= dStop.order) {
    return res.status(400).json({ success: false, message: 'Invalid pickup or drop stop' });
  }

  let segmentFareSum = 0;
  for (let i = pStop.order + 1; i <= dStop.order; i++) {
    const stop = ride.stops.find((s) => s.order === i);
    segmentFareSum += stop.fareFromPrevious;
  }
  const fare = segmentFareSum * seatsBooked;

  // Resolve passenger details
  let passName = passengerDetails.name;
  let passMobile = passengerDetails.mobile;
  if (passengerDetails.isSelf) {
    passName = customer.name;
    passMobile = customer.mobile;
  } else {
    const existing = await User.findOne({ mobile: passengerDetails.mobile });
    if (existing) passName = existing.name;
  }

  // Determine status based on booking mode
  const status = ride.bookingMode === 'auto_confirm' ? 'confirmed' : 'pending';

  const booking = await RideShareBooking.create({
    rideId,
    customerId: req.user.id,
    passengerDetails: {
      name: passName,
      mobile: passMobile,
      isSelf: passengerDetails.isSelf === true
    },
    pickupStop,
    dropStop,
    seatsBooked,
    fare,
    status
  });

  if (status === 'confirmed') {
    ride.seatsAvailable -= seatsBooked;
    await ride.save();
  }

  return success(res, status === 'confirmed' ? 'Seat booked successfully!' : 'Booking request sent to owner.', booking, 201);
});

// Update ride booking status (Accept / Reject / Cancel)
exports.updateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await RideShareBooking.findById(req.params.bookingId);
  if (!booking) {
    return res.status(404).json({ success: false, message: 'Booking not found' });
  }

  const ride = await RideSharePost.findById(booking.rideId);
  const isOwner = String(ride.ownerId) === req.user.id;
  const isCustomer = String(booking.customerId) === req.user.id;
  const { status } = req.body;

  if (['accepted', 'rejected'].includes(status) && !isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Owner action required to accept/reject' });
  }

  if (status === 'cancelled' && !isCustomer && !isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized to cancel booking' });
  }

  if (status === 'accepted') {
    if (ride.seatsAvailable < booking.seatsBooked) {
      return res.status(400).json({ success: false, message: 'Not enough seats available to confirm' });
    }
    booking.status = 'confirmed';
    ride.seatsAvailable -= booking.seatsBooked;
    await ride.save();
  } else if (status === 'rejected') {
    booking.status = 'rejected';
  } else if (status === 'cancelled') {
    // If it was already confirmed, restore seats
    if (booking.status === 'confirmed' || booking.status === 'picked_up') {
      ride.seatsAvailable += booking.seatsBooked;
      await ride.save();
    }
    booking.status = 'cancelled';
  } else {
    return res.status(400).json({ success: false, message: 'Invalid status update' });
  }

  await booking.save();
  return success(res, `Booking status updated to ${booking.status}`, booking);
});

// Owner starts the ride
exports.startRide = asyncHandler(async (req, res) => {
  const ride = await RideSharePost.findById(req.params.rideId);
  if (!ride) return res.status(404).json({ success: false, message: 'Ride not found' });
  if (String(ride.ownerId) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Only owner can start the ride' });
  }

  ride.status = 'started';
  await ride.save();

  // Send updates/notifications to passengers (simulated)
  return success(res, 'Ride share started! Passengers notified.', ride);
});

// Owner updates pickup status of booking
exports.updatePickupStatus = asyncHandler(async (req, res) => {
  const booking = await RideShareBooking.findById(req.params.bookingId);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

  const ride = await RideSharePost.findById(booking.rideId);
  if (String(ride.ownerId) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Only owner can update pickup status' });
  }

  booking.status = req.body.pickedUp ? 'picked_up' : 'confirmed';
  await booking.save();

  return success(res, req.body.pickedUp ? 'Passenger marked as Picked Up' : 'Passenger pickup status cleared', booking);
});

// Owner ends the ride
exports.endRide = asyncHandler(async (req, res) => {
  const ride = await RideSharePost.findById(req.params.rideId);
  if (!ride) return res.status(404).json({ success: false, message: 'Ride not found' });
  if (String(ride.ownerId) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Only owner can end the ride' });
  }

  ride.status = 'completed';
  await ride.save();

  // End all confirmed/picked_up bookings of this ride
  await RideShareBooking.updateMany(
    { rideId: ride._id, status: { $in: ['confirmed', 'picked_up'] } },
    { status: 'completed', isCompletedByOwner: true }
  );

  return success(res, 'Ride share completed successfully by owner!', ride);
});

// Customer completes booking (dual confirm)
exports.completeBooking = asyncHandler(async (req, res) => {
  const booking = await RideShareBooking.findById(req.params.bookingId);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
  if (String(booking.customerId) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  booking.isCompletedByCustomer = true;
  booking.status = 'completed';
  await booking.save();

  return success(res, 'Ride share booking marked as completed by customer.', booking);
});

// Admin force completes (for bypass of customer blocks)
exports.forceCompleteBooking = asyncHandler(async (req, res) => {
  const booking = await RideShareBooking.findById(req.params.bookingId);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

  booking.status = 'completed';
  booking.isCompletedByCustomer = true;
  booking.isCompletedByOwner = true;
  await booking.save();

  // Also complete the ride post if it was the last booking
  const ride = await RideSharePost.findById(booking.rideId);
  if (ride && ride.status !== 'completed') {
    ride.status = 'completed';
    await ride.save();
  }

  return success(res, 'Booking force completed by admin successfully.', booking);
});

// Get user bookings / history
exports.mine = asyncHandler(async (req, res) => {
  const bookings = await RideShareBooking.find({
    $or: [{ customerId: req.user.id }, { 'passengerDetails.mobile': req.user.mobile }]
  })
    .populate({ path: 'rideId', populate: { path: 'vehicleId' } })
    .sort({ createdAt: -1 });

  const postings = await RideSharePost.find({ ownerId: req.user.id })
    .populate('vehicleId')
    .sort({ createdAt: -1 });

  return success(res, 'My ride-share data fetched successfully', { bookings, postings });
});
