const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerType: { type: String, enum: ['personal_partner', 'business'], required: true },
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business' },
    vehicleType: { type: String, enum: ['car', 'bike', 'taxi', 'truck', 'tempo', 'bus', 'traveller'], required: true },
    serviceTypes: [{ type: String, enum: ['self_drive', 'cab', 'ride_share', 'transport'] }],
    brand: { type: String, required: true },
    model: { type: String, required: true },
    variant: { type: String, required: true },
    year: Number,
    fuelType: { type: String, enum: ['petrol', 'diesel', 'cng', 'electric', 'hybrid'], required: true },
    transmission: { type: String, enum: ['manual', 'automatic'], required: true },
    registrationNumber: { type: String, required: true, unique: true },
    rcImage: { type: String, required: true },
    hasInsurance: { type: Boolean, required: true },
    insuranceImage: String,
    insuranceValidTill: Date,
    hasYellowNumberPlate: { type: Boolean, required: true },
    hasPermit: { type: Boolean, default: false },
    permitStates: { type: [String], default: [] },
    permitValidTill: Date,
    pucImage: String,
    permitImage: String,
    fitnessImage: String,
    images: { type: [String], default: [], validate: [(value) => value.length > 0, 'At least one vehicle image is required'] },
    videos: { type: [String], default: [] },
    registeredOwnerName: { type: String, required: true },
    ownerRelation: { type: String, enum: ['self', 'other'], required: true },
    ownerContactEmail: String,
    ownerContactMobile: String,
    features: {
      ac: { type: Boolean, default: false },
      alloyWheels: { type: Boolean, default: false },
      bassTube: { type: Boolean, default: false },
      screen: { type: Boolean, default: false },
      sunroof: { type: Boolean, default: false }
    },
    pricePerDay: { type: Number, default: 0 },
    pricePerKm: { type: Number, default: 0 },
    securityDeposit: { type: Number, default: 0 },
    kmLimit: { type: Number, default: 0 },
    extraKmCharge: { type: Number, default: 0 },
    cities: [{
      cityName: { type: String, required: true },
      price: { type: Number, required: true, default: 0 },
      deposit: { type: Number, required: true, default: 0 },
      available: { type: Boolean, default: true }
    }],
    selfDriveEnabled: { type: Boolean, default: true },
    rideShareEnabled: { type: Boolean, default: false },
    cabEnabled: { type: Boolean, default: false },
    transportEnabled: { type: Boolean, default: false },
    moduleSettings: {
      selfDrive: {
        pricePerDay: { type: Number, default: 0 },
        deposit: { type: Number, default: 0 },
        includedKm: { type: Number, default: 0 },
        extraKmCharge: { type: Number, default: 0 },
        minBookingDays: { type: Number, default: 1 },
        maxBookingDays: { type: Number, default: 30 }
      },
      rideShare: {
        seatPrice: { type: Number, default: 0 },
        pickupPoints: { type: [String], default: [] },
        route: { type: String, default: '' },
        intermediateStops: { type: [String], default: [] }
      },
      cab: {
        driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        cabType: { type: String, default: '' },
        hasAc: { type: Boolean, default: true },
        priceRule: { type: String, default: '' },
        instantBooking: { type: Boolean, default: false }
      }
    },
    nextServiceDate: Date,
    pollutionExpiryDate: Date,
    fitnessExpiryDate: Date,
    driverHistory: [{
      driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      assignedAt: { type: Date, default: Date.now },
      releasedAt: Date
    }],
    healthScore: { type: Number, default: 96 },
    bookingFrequency: { type: Number, default: 0 },
    cancellationRate: { type: Number, default: 0 },
    maintenanceDelayDays: { type: Number, default: 0 },
    documentValidityScore: { type: Number, default: 100 },
    complaintsCount: { type: Number, default: 0 },
    viewsCount: { type: Number, default: 0 },
    wishlistCount: { type: Number, default: 0 },
    state: String,
    district: { type: String, index: true },
    city: { type: String, index: true },
    area: String,
    pincode: String,
    serviceRadius: { type: Number, default: 25 },
    status: { type: String, enum: ['draft', 'pending', 'approved', 'rejected', 'active', 'inactive', 'booked', 'maintenance'], default: 'pending' },
    adminApprovalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    preExistingDents: { type: [{ description: String, imageUrl: String }], default: [] },
    adminNotes: String
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
