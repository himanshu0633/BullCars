const mongoose = require('mongoose');

const saleListingSchema = new mongoose.Schema(
  {
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
    title: { type: String, required: true },
    brand: String,
    model: String,
    year: Number,
    fuelType: String,
    kmDriven: Number,
    expectedPrice: { type: Number, required: true },
    city: String,
    district: String,
    contactMobile: { type: String, required: true },
    images: { type: [String], default: [] },
    description: String,
    status: { type: String, enum: ['active', 'sold_out', 'inactive'], default: 'active' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('SaleListing', saleListingSchema);
