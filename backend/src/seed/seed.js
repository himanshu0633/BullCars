const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('../config/env');
const Rule = require('../models/rule.model');
const User = require('../models/user.model');
const Feature = require('../models/feature.model');
const Setting = require('../models/setting.model');

async function seed() {
  await mongoose.connect(env.mongoUri);

  const admin = await User.findOne({ role: 'admin' });
  if (!admin) {
    await User.create({
      name: env.admin.name,
      email: env.admin.email,
      mobile: env.admin.mobile,
      password: await bcrypt.hash(env.admin.password, 10),
      accountType: 'admin',
      role: 'admin',
      status: 'active',
      isEmailVerified: true,
      emailVerificationRequired: false,
      referralCode: 'BULLADMIN'
    });
    console.log(`Admin seeded: ${env.admin.email} / ${env.admin.password}`);
  }

  const rules = [
    { ruleName: 'Personal Partner Default', targetType: 'personal_partner', serviceType: 'all', unlockBy: 'referral', referralRequired: 5, paymentAmount: 199, vehicleLimit: 1, bookingLimit: 25, leadCredits: 10, reviewAccess: true, isActive: true },
    { ruleName: 'Business Owner Starter', targetType: 'business_owner', serviceType: 'all', unlockBy: 'both', referralRequired: 10, paymentAmount: 999, vehicleLimit: 5, bookingLimit: 100, leadCredits: 50, reviewAccess: true, isActive: true },
    { ruleName: 'Car Sell Business Starter', targetType: 'business_owner', serviceType: 'car_sell', unlockBy: 'both', referralRequired: 5, paymentAmount: 499, vehicleLimit: 0, bookingLimit: 0, listingLimit: 10, reviewAccess: true, isActive: true },
    { ruleName: 'Driver Partner', targetType: 'driver_partner', serviceType: 'cab', unlockBy: 'referral', referralRequired: 3, paymentAmount: 99, vehicleLimit: 0, bookingLimit: 50, leadCredits: 20, reviewAccess: true, isActive: true }
  ];

  for (const rule of rules) {
    await Rule.updateOne({ ruleName: rule.ruleName }, { $setOnInsert: rule }, { upsert: true });
  }
  console.log('Default rules seeded');

  // Seed features
  const features = [
    { name: 'vehicle_registration', displayName: 'Vehicle Registration Limit (+1)', featureType: 'vehicle_limit', appliesTo: ['all'], unlockBy: 'both', referralCost: 2, paymentAmount: 200, validityDays: 0, vehicleLimitGranted: 1 },
    { name: 'agreement_access', displayName: 'Online Agreement & OTP Verification', featureType: 'agreement', appliesTo: ['all'], unlockBy: 'both', referralCost: 2, paymentAmount: 200, validityDays: 0 },
    { name: 'aadhaar_verification', displayName: 'User Aadhaar verification benefits', featureType: 'aadhaar_verified', appliesTo: ['all'], unlockBy: 'both', referralCost: 5, paymentAmount: 500, validityDays: 60 },
    { name: 'view_reviews', displayName: 'View Customer Reviews History', featureType: 'review_access', appliesTo: ['all'], unlockBy: 'both', referralCost: 3, paymentAmount: 300, validityDays: 30, reviewAccessGranted: true },
    { name: 'booking_leads', displayName: 'Cab & Transport Lead Credits', featureType: 'booking_leads', appliesTo: ['cab', 'transport'], unlockBy: 'both', referralCost: 4, paymentAmount: 400, validityDays: 30, leadCreditsGranted: 20 },
    { name: 'competitor_offer_access', displayName: 'View Competing Owner Offers', featureType: 'competitor_offer', appliesTo: ['all'], unlockBy: 'both', referralCost: 3, paymentAmount: 300, validityDays: 15, competitorOfferAccessGranted: true },
    { name: 'sale_listing', displayName: 'Car Sale Listing Slot', featureType: 'sale_listing', appliesTo: ['car_sell'], unlockBy: 'both', referralCost: 2, paymentAmount: 199, validityDays: 30, listingLimitGranted: 1 }
  ];

  for (const feature of features) {
    await Feature.updateOne({ name: feature.name }, { $set: feature }, { upsert: true });
  }
  console.log('Unlockable features seeded');

  // Seed global setting
  await Setting.updateOne(
    { key: 'otp_bypass' },
    { $setOnInsert: { key: 'otp_bypass', value: false } },
    { upsert: true }
  );
  console.log('OTP Bypass setting seeded');

  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
