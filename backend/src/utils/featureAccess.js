const UserFeature = require('../models/user-feature.model');

const capabilityByFeature = {
  vehicle_registration: 'vehicle_limit',
  agreement_access: 'agreement',
  aadhaar_verification: 'aadhaar_verified',
  view_reviews: 'review_access',
  booking_leads: 'booking_leads',
  competitor_offer_access: 'competitor_offer',
  sale_listing: 'sale_listing'
};

function activeFeatureQuery(userId, featureType, serviceType) {
  const query = {
    userId,
    isActive: true,
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }]
  };
  const capabilityType = capabilityByFeature[featureType] || featureType;
  query.$and = [{
    $or: [
      { featureType },
      { capabilityType }
    ]
  }];
  if (serviceType) query.appliesTo = { $in: [serviceType, 'all'] };
  return query;
}

async function hasActiveFeature(userId, featureType, serviceType) {
  return Boolean(await UserFeature.exists(activeFeatureQuery(userId, featureType, serviceType)));
}

async function requireActiveFeature(userId, featureType, message, serviceType) {
  const allowed = await hasActiveFeature(userId, featureType, serviceType);
  if (!allowed) {
    throw Object.assign(new Error(message || `Unlock ${featureType} feature first`), { status: 400 });
  }
}

module.exports = { activeFeatureQuery, hasActiveFeature, requireActiveFeature };
