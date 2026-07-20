const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, unique: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    serviceType: { type: String, enum: ['self_drive', 'cab', 'ride_share', 'transport'], required: true },
    pickupLocation: { type: String, required: true },
    dropLocation: String,
    pickupDate: { type: Date, required: true },
    returnDate: Date,
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'confirmed', 'completed', 'cancelled'], default: 'pending' },
    offerPrice: { type: Number, default: 0 },
    finalAmount: { type: Number, default: 0 },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
