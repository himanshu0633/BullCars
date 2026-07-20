const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    reviewBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    tags: { type: [String], default: [] },
    comment: String,
    images: { type: [String], default: [] },
    replies: [
      {
        text: { type: String, required: true },
        replyBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        createdAt: { type: Date, default: Date.now }
      }
    ],
    // Self-drive customer review of vehicle/owner
    exactCarDelivered: { type: Boolean },
    // Self-drive owner review of customer
    driverMatchesBookingId: { type: Boolean },
    fuelStatusOk: { type: Boolean },
    carConditionOk: { type: Boolean },
    visibility: { type: String, enum: ['public', 'private'], default: 'public' },
    status: { type: String, enum: ['active', 'hidden', 'reported'], default: 'active' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Review', reviewSchema);
