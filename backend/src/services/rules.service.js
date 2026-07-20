const Referral = require('../models/referral.model');
const Rule = require('../models/rule.model');

async function activeRule(targetType, serviceType = 'all') {
  return Rule.findOne({ targetType, isActive: true, serviceType: { $in: [serviceType, 'all'] } }).sort({ vehicleLimit: -1 });
}

async function vehicleLimit(userId, targetType, serviceType = 'all') {
  const rule = await activeRule(targetType, serviceType);
  if (!rule) return targetType === 'personal_partner' ? 1 : 0;
  if (['referral', 'both'].includes(rule.unlockBy)) {
    const activeReferrals = await Referral.countDocuments({ referralBy: userId, status: { $in: ['active', 'verified'] } });
    const verifiedReferrals = await Referral.countDocuments({ referralBy: userId, status: 'verified' });
    const totalReferrals = await Referral.countDocuments({ referralBy: userId, status: { $ne: 'rejected' } });
    const unverifiedReferrals = Math.max(totalReferrals - verifiedReferrals, 0);
    if (
      activeReferrals < rule.referralRequired ||
      verifiedReferrals < (rule.verifiedReferralRequired || 0) ||
      unverifiedReferrals < (rule.unverifiedReferralAllowed || 0)
    ) {
      return targetType === 'personal_partner' ? 1 : 0;
    }
  }
  return rule.vehicleLimit;
}

module.exports = { activeRule, vehicleLimit };
