const mongoose = require('mongoose');

const rideShareBookingSchema = new mongoose.Schema(
  {
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'RideSharePost', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    passengerDetails: {
      name: { type: String, required: true },
      mobile: { type: String, required: true },
      isSelf: { type: Boolean, default: true }
    },
    pickupStop: { type: String, required: true },
    dropStop: { type: String, required: true },
    seatsBooked: { type: Number, required: true, min: 1 },
    fare: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'confirmed', 'picked_up', 'completed', 'cancelled'],
      default: 'pending'
    },
    isCompletedByCustomer: { type: Boolean, default: false },
    isCompletedByOwner: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('RideShareBooking', rideShareBookingSchema);
