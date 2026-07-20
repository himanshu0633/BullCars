const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/user.model');

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ success: false, message: 'Auth token required', errors: [] });
    const payload = jwt.verify(token, env.jwtAccessSecret);
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Account blocked or inactive', errors: [] });
    }
    if (
      user.role === 'business_owner' &&
      !['pending', 'verified'].includes(user.businessKycStatus) &&
      user.businessKycDueAt &&
      user.businessKycDueAt < new Date()
    ) {
      user.status = 'blocked';
      user.blockedReason = 'pending_business_kyc';
      await user.save();
      return res.status(403).json({ success: false, message: 'Account blocked due to pending business KYC. Submit KYC to continue.', errors: [] });
    }
    if (user.status === 'blocked') {
      const message = user.blockedReason === 'pending_business_kyc'
        ? 'Account blocked due to pending business KYC. Submit KYC to continue.'
        : 'Account blocked or inactive';
      return res.status(401).json({ success: false, message, errors: [] });
    }
    req.user = { id: String(user._id), role: user.role, accountType: user.accountType };
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token', errors: [] });
  }
}

function roles(...allowed) {
  return (req, res, next) => {
    if (!allowed.includes(req.user?.role)) {
      return res.status(403).json({ success: false, message: 'Permission denied', errors: [] });
    }
    next();
  };
}

module.exports = { auth, roles };
