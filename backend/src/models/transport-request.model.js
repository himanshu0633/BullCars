const mongoose = require('mongoose');

const transportOfferSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
    amount: { type: Number, required: true },
    tokenAmount: { type: Number, default: 0 },
    features: { type: [String], default: [] },
    note: String,
    status: { type: String, enum: ['sent', 'accepted', 'rejected', 'withdrawn'], default: 'sent' }
  },
  { timestamps: true }
);

const transportRequestSchema = new mongoose.Schema(
  {
    requestId: { type: String, unique: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    serviceType: { type: String, enum: ['cab', 'transport', 'travel_partner'], required: true },
    pickupLocation: { type: String, required: true },
    dropLocation: { type: String, required: true },
    pickupDate: { type: Date, required: true },
    returnDate: Date,
    passengers: { type: Number, default: 1 },
    requestedFeatures: { type: [String], default: [] },
    budget: { type: Number, default: 0 },
    note: String,
    status: { type: String, enum: ['open', 'offer_selected', 'closed', 'cancelled'], default: 'open' },
    closeReason: String,
    selectedOfferId: mongoose.Schema.Types.ObjectId,
    offers: { type: [transportOfferSchema], default: [] }
  },
  { timestamps: true }
);

module.exports = mongoose.model('TransportRequest', transportRequestSchema);
