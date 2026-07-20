const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const Business = require('../models/business.model');
const Referral = require('../models/referral.model');
const User = require('../models/user.model');
const { sendEmailOtp } = require('../services/mail.service');
const asyncHandler = require('../utils/asyncHandler');
const { referralCode } = require('../utils/referralCode');
const { success } = require('../utils/apiResponse');

function signTokens(user) {
  const payload = { sub: String(user._id), role: user.role, accountType: user.accountType };
  return {
    accessToken: jwt.sign(payload, env.jwtAccessSecret, { expiresIn: env.jwtAccessExpires }),
    refreshToken: jwt.sign(payload, env.jwtRefreshSecret, { expiresIn: env.jwtRefreshExpires })
  };
}

function cleanUser(user) {
  const data = user.toObject ? user.toObject() : user;
  delete data.password;
  delete data.refreshTokenHash;
  delete data.emailVerificationOtp;
  delete data.emailVerificationOtpExpiresAt;
  return data;
}

function createOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function setAndSendEmailOtp(user) {
  const otp = createOtp();
  user.emailVerificationOtp = await bcrypt.hash(otp, 10);
  user.emailVerificationOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();
  const mail = await sendEmailOtp(user.email, otp).catch((error) => {
    console.error('Email OTP send failed', error);
    if (!env.email.exposeOtp) throw error;
    return { sent: false, simulated: true };
  });
  return env.email.exposeOtp || mail.simulated ? otp : undefined;
}

async function enforceBusinessKycLogin(user) {
  if (user.role !== 'business_owner') return null;
  if (user.businessKycStatus === 'verified' || user.businessKycStatus === 'pending') return null;

  const businesses = await Business.find({ ownerId: user._id }).sort({ createdAt: -1 });
  if (!businesses.length) return null;
  const hasVerifiedKyc = businesses.some((business) => business.kycStatus === 'verified');
  const hasPendingKyc = businesses.some((business) => business.kycStatus === 'pending');
  if (hasVerifiedKyc) {
    user.businessKycStatus = 'verified';
    user.businessKycDueAt = undefined;
    await user.save();
    return null;
  }
  if (hasPendingKyc) {
    user.businessKycStatus = 'pending';
    user.businessKycDueAt = undefined;
    await user.save();
    return null;
  }

  const hasApprovedBusiness = businesses.some((business) => business.approvalStatus === 'approved');
  if (!hasApprovedBusiness) {
    return {
      status: 403,
      message: 'Business approval pending. Complete KYC to login before admin approval.'
    };
  }

  if (!user.businessKycDueAt) {
    user.businessKycDueAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await user.save();
    return null;
  }

  if (user.businessKycDueAt < new Date()) {
    user.status = 'blocked';
    user.blockedReason = 'pending_business_kyc';
    await user.save();
    return {
      status: 403,
      message: 'Account blocked due to pending business KYC. Submit KYC to continue.'
    };
  }

  return null;
}

exports.register = asyncHandler(async (req, res) => {
  const exists = await User.findOne({ $or: [{ mobile: req.body.mobile }, { email: req.body.email }] }).select('+emailVerificationOtp +emailVerificationOtpExpiresAt');
  if (exists) {
    if (exists.emailVerificationRequired && !exists.isEmailVerified && exists.email === String(req.body.email).toLowerCase()) {
      const devOtp = await setAndSendEmailOtp(exists);
      return success(res, 'Account already created. Email OTP sent again.', {
        user: cleanUser(exists),
        requiresEmailVerification: true,
        ...(devOtp ? { otp: devOtp } : {})
      });
    }
    return res.status(400).json({ success: false, message: 'User already registered', errors: [] });
  }

  let code = referralCode(req.body.name);
  while (await User.exists({ referralCode: code })) code = referralCode(req.body.name);

  const user = await User.create({
    ...req.body,
    password: await bcrypt.hash(req.body.password, 10),
    referralCode: code,
    isEmailVerified: false,
    emailVerificationRequired: true,
    role: req.body.accountType === 'business' ? 'business_owner' : 'customer'
  });

  if (req.body.referredBy) {
    const referrer = await User.findOne({ referralCode: req.body.referredBy });
    if (referrer) {
      await Referral.create({
        referralBy: referrer._id,
        referralUser: user._id,
        referralCodeUsed: req.body.referredBy,
        rewardGiven: true
      });
    }
  }

  const devOtp = await setAndSendEmailOtp(user);
  return success(res, 'Registration successful. Email OTP sent.', {
    user: cleanUser(user),
    requiresEmailVerification: true,
    ...(devOtp ? { otp: devOtp } : {})
  }, 201);
});

exports.login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  const user = await User.findOne({ $or: [{ mobile: identifier }, { email: String(identifier).toLowerCase() }] }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ success: false, message: 'Invalid credentials', errors: [] });
  }
  if (user.status === 'blocked') {
    const message = user.blockedReason === 'pending_business_kyc'
      ? 'Account blocked due to pending business KYC. Submit KYC to continue.'
      : 'Account is blocked';
    return res.status(401).json({ success: false, message, errors: [] });
  }
  if (user.emailVerificationRequired && !user.isEmailVerified) {
    return res.status(403).json({ success: false, message: 'Please verify your email OTP before login', errors: [] });
  }
  const businessKycBlock = await enforceBusinessKycLogin(user);
  if (businessKycBlock) {
    return res.status(businessKycBlock.status).json({ success: false, message: businessKycBlock.message, errors: [] });
  }
  const tokens = signTokens(user);
  user.refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
  await user.save();
  return success(res, 'Login successful', { user: cleanUser(user), ...tokens });
});

exports.verifyEmail = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password +emailVerificationOtp +emailVerificationOtpExpiresAt');
  if (!user) return res.status(404).json({ success: false, message: 'User not found', errors: [] });
  if (user.isEmailVerified) return res.status(400).json({ success: false, message: 'Email already verified', errors: [] });
  if (!user.emailVerificationOtp || !user.emailVerificationOtpExpiresAt) {
    return res.status(400).json({ success: false, message: 'OTP not generated. Please resend OTP.', errors: [] });
  }
  if (user.emailVerificationOtpExpiresAt < new Date()) {
    return res.status(400).json({ success: false, message: 'OTP expired. Please resend OTP.', errors: [] });
  }
  if (!(await bcrypt.compare(otp, user.emailVerificationOtp))) {
    return res.status(400).json({ success: false, message: 'Invalid OTP', errors: [] });
  }

  user.isEmailVerified = true;
  user.emailVerificationRequired = false;
  user.emailVerificationOtp = undefined;
  user.emailVerificationOtpExpiresAt = undefined;
  const tokens = signTokens(user);
  user.refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
  await user.save();
  return success(res, 'Email verified successfully', { user: cleanUser(user), ...tokens });
});

exports.resendEmailOtp = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() }).select('+emailVerificationOtp +emailVerificationOtpExpiresAt');
  if (!user) return res.status(404).json({ success: false, message: 'User not found', errors: [] });
  if (user.isEmailVerified) return res.status(400).json({ success: false, message: 'Email already verified', errors: [] });

  const devOtp = await setAndSendEmailOtp(user);
  return success(res, 'Email OTP sent', {
    requiresEmailVerification: true,
    ...(devOtp ? { otp: devOtp } : {})
  });
});

exports.refresh = asyncHandler(async (req, res) => {
  const payload = jwt.verify(req.body.refreshToken, env.jwtRefreshSecret);
  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user?.refreshTokenHash || !(await bcrypt.compare(req.body.refreshToken, user.refreshTokenHash))) {
    return res.status(401).json({ success: false, message: 'Invalid refresh token', errors: [] });
  }
  const tokens = signTokens(user);
  user.refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
  await user.save();
  return success(res, 'Token refreshed', tokens);
});
