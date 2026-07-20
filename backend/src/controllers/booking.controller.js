const { v4: uuid } = require('uuid');
const BookingMaster = require('../models/booking-master.model');
const SelfDriveBooking = require('../models/self-drive-booking.model');
const CabBooking = require('../models/cab-booking.model');
const TransportBooking = require('../models/transport-booking.model');
const RideShareBooking = require('../models/ride-share-booking.model');
const Vehicle = require('../models/vehicle.model');
const User = require('../models/user.model');
const trustScore = require('../services/trust-score.service');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { isUserBlockedByActiveTransactions } = require('../utils/activeBlock');

exports.create = asyncHandler(async (req, res) => {
  const isBlocked = await isUserBlockedByActiveTransactions(req.user.id);
  if (isBlocked) {
    return res.status(400).json({
      success: false,
      message: 'You have an active booking/journey or ride-share that is not completed. Please complete it first.'
    });
  }

  // Ensure owner plan limits and active slots check
  if (req.body.vehicleId) {
    const vehicle = await Vehicle.findById(req.body.vehicleId);
    if (vehicle && vehicle.status === 'maintenance') {
      return res.status(400).json({ success: false, message: 'Vehicle is currently in maintenance and not available for bookings.' });
    }
  }

  const bookingId = `BC-${uuid().slice(0, 8).toUpperCase()}`;
  const bookingNumber = `BK-${Math.floor(100000 + Math.random() * 900000)}`;
  const moduleType = req.body.serviceType || 'self_drive';

  const master = await BookingMaster.create({
    bookingId,
    bookingNumber,
    moduleType,
    customerId: req.user.id,
    ownerId: req.body.ownerId,
    vehicleId: req.body.vehicleId,
    driverId: req.body.driverId,
    cityId: req.body.cityId || req.body.city || '',
    status: 'pending',
    dates: { createdAt: new Date() },
    pricing: {
      baseAmount: Number(req.body.price || req.body.baseAmount || 0),
      extraCharges: Number(req.body.extraCharges || 0),
      discount: Number(req.body.discount || 0),
      couponCode: req.body.couponCode || '',
      referralBenefit: Number(req.body.referralBenefit || 0),
      finalAmount: Number(req.body.finalAmount || req.body.price || 0)
    },
    timeline: [{ status: 'pending', changedBy: 'customer', reason: 'Booking request submitted', timestamp: new Date() }],
    statusLogs: [{
      status: 'pending',
      changedBy: 'customer',
      reason: 'Booking requested',
      timestamp: new Date(),
      device: req.headers['user-agent'] || 'Unknown Device',
      ip: req.ip || '127.0.0.1'
    }]
  });

  // Create module-specific record
  if (moduleType === 'self_drive') {
    await SelfDriveBooking.create({
      bookingMasterId: master._id,
      pickupDate: req.body.pickupDate || new Date(),
      returnDate: req.body.returnDate || new Date(Date.now() + 86400000),
      deposit: Number(req.body.deposit || 0),
      includedKm: Number(req.body.includedKm || 0),
      extraKmCharge: Number(req.body.extraKmCharge || 0),
      fuelPolicy: req.body.fuelPolicy || 'Full to Full'
    });
  } else if (moduleType === 'cab') {
    await CabBooking.create({
      bookingMasterId: master._id,
      driverId: req.body.driverId,
      pickup: req.body.pickupLocation || req.body.pickup || '',
      drop: req.body.dropLocation || req.body.drop || '',
      estimatedFare: Number(req.body.finalAmount || req.body.price || 0),
      otp: Math.floor(1000 + Math.random() * 9000).toString()
    });
  } else if (moduleType === 'transport') {
    await TransportBooking.create({
      bookingMasterId: master._id,
      vehicleType: req.body.vehicleType || 'tempo',
      loadType: req.body.loadType || 'general',
      weight: Number(req.body.weight || 0),
      pickup: req.body.pickupLocation || req.body.pickup || '',
      drop: req.body.dropLocation || req.body.drop || ''
    });
  } else if (moduleType === 'ride_share') {
    // If there's an existing RideSharePost, link or create
    await RideShareBooking.create({
      rideId: req.body.rideId || req.body.vehicleId, // RideSharePost ID
      customerId: req.user.id,
      passengerDetails: req.body.passengerDetails || { name: req.user.name || 'Passenger', mobile: req.user.mobile || '', isSelf: true },
      pickupStop: req.body.pickupLocation || req.body.pickup || '',
      dropStop: req.body.dropLocation || req.body.drop || '',
      seatsBooked: Number(req.body.seatsBooked || 1),
      fare: Number(req.body.finalAmount || req.body.price || 0)
    });
  }

  // Populate master booking
  const populated = await BookingMaster.findById(master._id).populate('vehicleId customerId ownerId');
  return success(res, 'Booking request created successfully', populated, 201);
});

exports.mine = asyncHandler(async (req, res) => {
  const masters = await BookingMaster.find({
    $or: [{ customerId: req.user.id }, { ownerId: req.user.id }, { driverId: req.user.id }]
  })
    .populate('vehicleId customerId ownerId driverId')
    .sort({ createdAt: -1 });

  // Fetch module specific details for each master record
  const enriched = await Promise.all(
    masters.map(async (master) => {
      let moduleDetails = null;
      if (master.moduleType === 'self_drive') {
        moduleDetails = await SelfDriveBooking.findOne({ bookingMasterId: master._id });
      } else if (master.moduleType === 'cab') {
        moduleDetails = await CabBooking.findOne({ bookingMasterId: master._id });
      } else if (master.moduleType === 'transport') {
        moduleDetails = await TransportBooking.findOne({ bookingMasterId: master._id });
      } else if (master.moduleType === 'ride_share') {
        moduleDetails = await RideShareBooking.findOne({ customerId: master.customerId, rideId: master.vehicleId });
      }
      return {
        ...master.toObject(),
        moduleDetails
      };
    })
  );

  return success(res, 'Bookings fetched', enriched);
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const master = await BookingMaster.findById(req.params.id);
  if (!master) {
    return res.status(404).json({ success: false, message: 'Booking not found' });
  }

  const isOwner = String(master.ownerId) === req.user.id;
  const isCustomer = String(master.customerId) === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isCustomer && !isAdmin) {
    return res.status(403).json({ success: false, message: 'Booking access denied' });
  }

  const newStatus = req.body.status;
  const reason = req.body.reason || 'Status update';

  // Audit Log details
  const ip = req.ip || '127.0.0.1';
  const device = req.headers['user-agent'] || 'Unknown Device';
  const changedByStr = isAdmin ? 'admin' : (isOwner ? 'owner' : 'customer');

  master.status = newStatus;
  master.timeline.push({ status: newStatus, changedBy: changedByStr, reason, timestamp: new Date() });
  master.statusLogs.push({
    status: newStatus,
    changedBy: changedByStr,
    reason,
    timestamp: new Date(),
    device,
    ip
  });

  if (newStatus === 'confirmed') {
    master.dates.confirmedAt = new Date();
  } else if (newStatus === 'running') {
    master.dates.startedAt = new Date();
  } else if (newStatus === 'completed') {
    master.dates.completedAt = new Date();
    // Update ratings if provided
    if (req.body.customerRating) master.ratings.customerRating = req.body.customerRating;
    if (req.body.ownerRating) master.ratings.ownerRating = req.body.ownerRating;

    // Recalculate trust scores upon completion
    if (master.customerId) await trustScore.calculate('customer', master.customerId);
    if (master.ownerId) await trustScore.calculate('owner', master.ownerId);
    if (master.vehicleId) await trustScore.calculate('vehicle', master.vehicleId);
  } else if (newStatus === 'cancelled' || newStatus === 'rejected') {
    master.dates.cancelledAt = new Date();
  }

  await master.save();

  // Update status in RideShareBooking if applicable
  if (master.moduleType === 'ride_share') {
    const rsStatusMap = {
      pending: 'pending',
      confirmed: 'confirmed',
      running: 'picked_up',
      completed: 'completed',
      cancelled: 'cancelled',
      rejected: 'rejected'
    };
    await RideShareBooking.findOneAndUpdate(
      { customerId: master.customerId, rideId: master.vehicleId },
      { status: rsStatusMap[newStatus] || newStatus }
    );
  }

  return success(res, `Booking status updated to ${newStatus}`, master);
});
