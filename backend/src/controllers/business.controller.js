const Business = require('../models/business.model');
const User = require('../models/user.model');
const { sendEmail } = require('../services/mail.service');
const { vehicleLimit } = require('../services/rules.service');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

const kycFields = ['kycIdType', 'kycIdNumber', 'kycFrontImage', 'kycBackImage'];

function hasKycPayload(body) {
  return body.kycConsent === true && kycFields.every((key) => !!body[key]);
}

async function notify(to, subject, text) {
  if (!to) return;
  await sendEmail({ to, subject, text }).catch((error) => console.error('Business email failed', error));
}

exports.create = asyncHandler(async (req, res) => {
  const limit = await vehicleLimit(req.user.id, 'business_owner', req.body.businessType);
  const kycSubmitted = hasKycPayload(req.body);
  const business = await Business.create({
    ...req.body,
    ownerId: req.user.id,
    vehicleLimit: limit,
    kycConsent: !!req.body.kycConsent,
    kycStatus: kycSubmitted ? 'pending' : 'not_submitted',
    kycSubmittedAt: kycSubmitted ? new Date() : undefined
  });
  if (kycSubmitted) {
    const user = await User.findByIdAndUpdate(req.user.id, {
      status: 'active',
      blockedReason: undefined,
      businessKycStatus: 'pending',
      businessKycDueAt: undefined
    }, { new: true });
    await notify(user?.email, 'BullCars business KYC submitted', 'Your business KYC has been submitted and is pending admin review.');
  }
  return success(res, 'Business submitted for approval', business, 201);
});

exports.mine = asyncHandler(async (req, res) => {
  const businesses = await Business.find({ ownerId: req.user.id }).sort({ createdAt: -1 });
  return success(res, 'Businesses fetched', businesses);
});

exports.list = asyncHandler(async (req, res) => {
  const businesses = await Business.find(req.query).populate('ownerId', 'name mobile email').sort({ createdAt: -1 });
  return success(res, 'Businesses fetched', businesses);
});

exports.approve = asyncHandler(async (req, res) => {
  const business = await Business.findByIdAndUpdate(req.params.id, { approvalStatus: req.params.status }, { new: true });
  if (!business) return res.status(404).json({ success: false, message: 'Business not found', errors: [] });
  const user = await User.findById(business.ownerId);
  if (user && req.params.status === 'approved') {
    if (business.kycStatus === 'verified') {
      user.businessKycStatus = 'verified';
      user.businessKycVerifiedAt = business.kycVerifiedAt || new Date();
      user.businessKycDueAt = undefined;
    } else if (business.kycStatus === 'pending') {
      user.businessKycStatus = 'pending';
      user.businessKycDueAt = undefined;
    } else {
      user.businessKycStatus = 'unverified';
      user.businessKycDueAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }
    user.status = 'active';
    user.blockedReason = undefined;
    await user.save();
    await notify(
      user.email,
      'BullCars business approved',
      user.businessKycDueAt
        ? 'Your business is approved. Please complete KYC within 30 days to avoid account block.'
        : 'Your business is approved.'
    );
  }
  return success(res, `Business ${req.params.status}`, business);
});

exports.submitKyc = asyncHandler(async (req, res) => {
  const lookup = [];
  if (req.body.email) lookup.push({ email: String(req.body.email).toLowerCase() });
  if (req.body.mobile) lookup.push({ mobile: req.body.mobile });
  const user = req.user?.id
    ? await User.findById(req.user.id)
    : lookup.length ? await User.findOne({ role: 'business_owner', $or: lookup }) : null;
  if (!user) return res.status(404).json({ success: false, message: 'Business owner not found', errors: [] });

  const business = req.body.businessId
    ? await Business.findOne({ _id: req.body.businessId, ownerId: user._id })
    : await Business.findOne({ ownerId: user._id }).sort({ createdAt: -1 });
  if (!business) return res.status(404).json({ success: false, message: 'Business not found', errors: [] });
  if (!hasKycPayload(req.body)) {
    return res.status(400).json({ success: false, message: 'KYC ID type, number, front image and back image are required', errors: [] });
  }

  business.kycConsent = true;
  business.kycIdType = req.body.kycIdType;
  business.kycIdNumber = req.body.kycIdNumber;
  business.kycFrontImage = req.body.kycFrontImage;
  business.kycBackImage = req.body.kycBackImage;
  business.kycStatus = 'pending';
  business.kycSubmittedAt = new Date();
  business.kycRejectedAt = undefined;
  business.kycAdminNotes = undefined;
  await business.save();

  user.status = 'active';
  user.blockedReason = undefined;
  user.businessKycStatus = 'pending';
  user.businessKycDueAt = undefined;
  await user.save();
  await notify(user.email, 'BullCars business KYC submitted', 'Your business KYC has been submitted and is pending admin review.');
  return success(res, 'Business KYC submitted for admin review', business);
});

exports.reviewKyc = asyncHandler(async (req, res) => {
  const status = req.params.status === 'verified' ? 'verified' : 'rejected';
  const business = await Business.findById(req.params.id);
  if (!business) return res.status(404).json({ success: false, message: 'Business not found', errors: [] });

  business.kycStatus = status;
  business.kycAdminNotes = req.body.adminNotes;
  if (status === 'verified') {
    business.kycVerifiedAt = new Date();
    business.kycRejectedAt = undefined;
  } else {
    business.kycRejectedAt = new Date();
  }
  await business.save();

  const user = await User.findById(business.ownerId);
  if (user) {
    user.businessKycStatus = status;
    user.businessKycVerifiedAt = status === 'verified' ? business.kycVerifiedAt : undefined;
    user.businessKycDueAt = status === 'verified' ? undefined : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    user.status = 'active';
    user.blockedReason = undefined;
    await user.save();
    await notify(
      user.email,
      `BullCars business KYC ${status}`,
      status === 'verified'
        ? 'Your business KYC has been verified.'
        : 'Your business KYC was rejected. Please submit updated KYC within 30 days.'
    );
  }
  return success(res, `Business KYC ${status}`, business);
});
