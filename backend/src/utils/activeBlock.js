const Booking = require('../models/booking.model');
const Journey = require('../models/journey.model');
const RideShareBooking = require('../models/ride-share-booking.model');
const RideSharePost = require('../models/ride-share-post.model');

/**
 * Checks if a user has any active (incomplete) booking, journey, or ride-share.
 * If true, they are blocked from performing new bookings, postings, or starts.
 */
exports.isUserBlockedByActiveTransactions = async (userId) => {
  // 1. Check if user has an incomplete self-drive journey (as customer)
  const activeJourney = await Journey.findOne({
    customerId: userId,
    status: { $nin: ['completed', 'closed'] }
  });
  if (activeJourney) return true;

  // 2. Check if user has an incomplete self-drive booking (as customer)
  const activeBooking = await Booking.findOne({
    customerId: userId,
    status: { $in: ['pending', 'accepted', 'confirmed'] },
    serviceType: 'self_drive'
  });
  if (activeBooking) return true;

  // 3. Check if user has active ride-share bookings (as passenger)
  const activeRideBooking = await RideShareBooking.findOne({
    customerId: userId,
    status: { $in: ['pending', 'accepted', 'confirmed', 'picked_up'] }
  });
  if (activeRideBooking) return true;

  // 4. Check if user has active ride-share postings (as driver/owner)
  const activeRidePost = await RideSharePost.findOne({
    ownerId: userId,
    status: { $in: ['pending', 'started'] }
  });
  if (activeRidePost) return true;

  return false;
};
