const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, unique: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationRequired: { type: Boolean, default: false },
    emailVerificationOtp: { type: String, select: false },
    emailVerificationOtpExpiresAt: { type: Date, select: false },
    password: { type: String, required: true, select: false },
    profileImage: String,
    accountType: { type: String, enum: ['personal', 'business', 'admin'], default: 'personal' },
    role: { type: String, enum: ['customer', 'partner', 'business_owner', 'admin'], default: 'customer' },
    status: { type: String, enum: ['pending', 'active', 'blocked', 'suspended', 'deleted'], default: 'active' },
    blockedReason: String,
    businessKycStatus: { type: String, enum: ['unverified', 'pending', 'verified', 'rejected'], default: 'unverified' },
    businessKycDueAt: Date,
    businessKycVerifiedAt: Date,
    state: String,
    district: { type: String, index: true },
    city: { type: String, index: true },
    area: String,
    pincode: String,
    dob: Date,
    gender: { type: String, enum: ['male', 'female', 'other', 'unspecified'], default: 'unspecified' },
    address: {
      country: { type: String, default: 'India' },
      state: String,
      district: String,
      city: String,
      area: String,
      pincode: String
    },
    savedAddresses: [{
      label: { type: String, required: true }, // e.g. Home, Office, Hotel, Friend
      address: { type: String, required: true }
    }],
    emergencyContacts: [{
      name: { type: String, required: true },
      relation: { type: String, required: true },
      mobile: { type: String, required: true },
      email: String
    }],
    wishlist: {
      vehicles: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' }],
      rides: [{ type: mongoose.Schema.Types.ObjectId, ref: 'RideSharePost' }],
      owners: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
    },
    favouriteOwners: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    blockedOwners: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    preferences: {
      selfDrive: {
        transmission: { type: String, enum: ['manual', 'automatic', 'both', ''], default: '' },
        fuelType: { type: String, enum: ['petrol', 'diesel', 'cng', 'electric', 'hybrid', 'any', ''], default: '' },
        vehicleType: { type: String, default: '' },
        budgetMin: { type: Number, default: 0 },
        budgetMax: { type: Number, default: 100000 }
      },
      rideShare: {
        womenOnly: { type: Boolean, default: false },
        acOnly: { type: Boolean, default: false },
        nonSmoking: { type: Boolean, default: false },
        petsAllowed: { type: Boolean, default: false },
        musicPreference: { type: String, default: '' }
      }
    },
    documents: {
      drivingLicense: {
        dlNumber: String,
        frontImage: String,
        backImage: String,
        expiryDate: Date,
        status: { type: String, enum: ['unverified', 'pending', 'verified', 'rejected'], default: 'unverified' },
        rejectReason: String
      },
      identityProof: {
        idType: { type: String, enum: ['aadhaar', 'passport', 'voter_id', 'none'], default: 'none' },
        idNumber: String,
        frontImage: String,
        backImage: String,
        status: { type: String, enum: ['unverified', 'pending', 'verified', 'rejected'], default: 'unverified' },
        rejectReason: String
      }
    },
    documentUpdateRequests: [{
      documentType: { type: String, enum: ['drivingLicense', 'identityProof'] },
      oldDocument: mongoose.Schema.Types.Mixed,
      newDocument: mongoose.Schema.Types.Mixed,
      reason: String,
      status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
      createdAt: { type: Date, default: Date.now }
    }],
    referralPointsWallet: {
      availablePoints: { type: Number, default: 0 },
      usedPoints: { type: Number, default: 0 },
      expiredPoints: { type: Number, default: 0 },
      lifetimePoints: { type: Number, default: 0 }
    },
    referralLevel: { type: String, enum: ['Bronze', 'Silver', 'Gold', 'Platinum'], default: 'Bronze' },
    notificationSettings: {
      bookingUpdates: { type: Boolean, default: true },
      rideUpdates: { type: Boolean, default: true },
      referrals: { type: Boolean, default: true },
      offers: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true }
    },
    safetySettings: {
      notifyEmergencyContacts: { type: Boolean, default: false },
      shareTrackingLink: { type: Boolean, default: false },
      sosActive: { type: Boolean, default: false }
    },
    reputation: {
      completedBookingsCount: { type: Number, default: 0 },
      cancelledBookingsCount: { type: Number, default: 0 },
      noShowCount: { type: Number, default: 0 },
      averageRating: { type: Number, default: 5 },
      trustScore: { type: Number, default: 100 },
      onTimeReturnRate: { type: Number, default: 100 },
      issueHistory: {
        damageCases: { type: Number, default: 0 },
        fuelDifference: { type: Number, default: 0 },
        extraKm: { type: Number, default: 0 },
        lateReturn: { type: Number, default: 0 },
        cleaningCharges: { type: Number, default: 0 },
        pendingAmount: { type: Number, default: 0 },
        unresolvedIssues: { type: Number, default: 0 }
      }
    },
    userActivity: {
      lastLogin: Date,
      lastLogout: Date,
      loginCount: { type: Number, default: 0 },
      device: String,
      browser: String,
      platform: String,
      appVersion: String,
      ip: String,
      city: String,
      state: String
    },
    serviceRadius: { type: Number, default: 25 },
    referralCode: { type: String, unique: true, index: true },
    referredBy: String,
    isPartner: { type: Boolean, default: false },
    partnerStatus: { type: String, enum: ['none', 'pending', 'approved', 'rejected'], default: 'none' },
    points: { type: Number, default: 0 },
    isAadhaarVerified: { type: Boolean, default: false },
    aadhaarDetails: {
      aadhaarNumber: String,
      nameOnAadhaar: String,
      verifiedAt: Date
    },
    refreshTokenHash: { type: String, select: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
