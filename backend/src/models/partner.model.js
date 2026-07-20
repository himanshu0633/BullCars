const mongoose = require('mongoose');

const partnerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    partnerType: { type: String, enum: ['vehicle_partner', 'driver_partner', 'vehicle_driver_partner'], required: true },
    drivingLicenceNumber: String,
    licenceFrontImage: String,
    licenceBackImage: String,
    experience: Number,
    vehicleAllowedLimit: { type: Number, default: 1 },
    approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    adminNotes: String
  },
  { timestamps: true }
);

module.exports = mongoose.model('Partner', partnerSchema);
