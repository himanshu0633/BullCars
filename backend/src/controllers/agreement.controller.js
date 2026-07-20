const Agreement = require('../models/agreement.model');
const AgreementTemplate = require('../models/agreement-template.model');
const Booking = require('../models/booking.model');
const Vehicle = require('../models/vehicle.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const makeId = require('../utils/id');
const { createPdfDocument } = require('../services/pdf.service');

const typeByService = {
  self_drive: 'self_drive_agreement',
  cab: 'cab_booking_agreement',
  ride_share: 'ride_sharing_agreement',
  transport: 'transport_agreement'
};

function renderTemplate(content, variables) {
  return content.replace(/\{\{(\w+)\}\}/g, (_match, key) => variables[key] ?? '');
}

exports.createTemplate = asyncHandler(async (req, res) => success(res, 'Agreement template created', await AgreementTemplate.create(req.body), 201));

exports.updateTemplate = asyncHandler(async (req, res) => {
  const template = await AgreementTemplate.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!template) return res.status(404).json({ success: false, message: 'Agreement template not found', errors: [] });
  return success(res, 'Agreement template updated', template);
});

exports.generate = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.body.bookingId).populate('customerId ownerId');
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found', errors: [] });
  const vehicle = await Vehicle.findById(booking.vehicleId);
  const template = await AgreementTemplate.findOne({ serviceType: booking.serviceType, status: 'active' }).sort({ updatedAt: -1 });
  if (!template) return res.status(400).json({ success: false, message: 'Active agreement template not found', errors: [] });
  const variables = {
    customerName: booking.customerId?.name,
    ownerName: booking.ownerId?.name,
    vehicleNumber: vehicle?.registrationNumber,
    bookingId: booking.bookingId,
    pickupDate: booking.pickupDate,
    returnDate: booking.returnDate,
    securityDeposit: vehicle?.securityDeposit,
    rentAmount: booking.finalAmount || booking.offerPrice,
    terms: req.body.terms || ''
  };
  const generatedContent = renderTemplate(template.agreementContent, variables);
  const document = createPdfDocument('rental-agreement', booking.bookingId, { generatedContent });
  const agreement = await Agreement.create({
    agreementId: makeId('AGR'),
    bookingId: booking._id,
    customerId: booking.customerId._id,
    ownerId: booking.ownerId._id,
    vehicleId: booking.vehicleId,
    agreementType: typeByService[booking.serviceType],
    templateId: template._id,
    generatedContent,
    generatedPdfUrl: document.pdfUrl
  });
  return success(res, 'Agreement generated', agreement, 201);
});

exports.sign = asyncHandler(async (req, res) => {
  const agreement = await Agreement.findById(req.params.id);
  if (!agreement) return res.status(404).json({ success: false, message: 'Agreement not found', errors: [] });
  if (req.body.customerSignature) agreement.customerSignature = req.body.customerSignature;
  if (req.body.ownerSignature) agreement.ownerSignature = req.body.ownerSignature;
  agreement.status = agreement.customerSignature && agreement.ownerSignature ? 'signed' : 'partially_signed';
  if (agreement.status === 'signed') agreement.signedAt = new Date();
  await agreement.save();
  return success(res, 'Agreement signed', agreement);
});

exports.download = asyncHandler(async (req, res) => {
  const agreement = await Agreement.findById(req.params.id);
  if (!agreement) return res.status(404).json({ success: false, message: 'Agreement not found', errors: [] });
  return success(res, 'Agreement PDF ready', { generatedPdfUrl: agreement.generatedPdfUrl, agreement });
});

exports.byBooking = asyncHandler(async (req, res) => success(res, 'Agreement fetched', await Agreement.findOne({ bookingId: req.params.bookingId })));

const Setting = require('../models/setting.model');
const UserFeature = require('../models/user-feature.model');

// Check feature ownership
exports.checkAgreementFeature = async (ownerId) => {
  const activeFeature = await UserFeature.findOne({
    userId: ownerId,
    featureType: 'agreement_access',
    isActive: true,
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }]
  });
  return !!activeFeature;
};

exports.sendOtp = asyncHandler(async (req, res) => {
  const agreement = await Agreement.findById(req.params.id);
  if (!agreement) {
    return res.status(404).json({ success: false, message: 'Agreement not found' });
  }

  const bypassSetting = await Setting.findOne({ key: 'otp_bypass' });
  const isBypassed = bypassSetting ? bypassSetting.value === true : false;

  if (isBypassed) {
    return success(res, 'OTP verification bypassed by admin', { bypassed: true });
  }

  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  agreement.otp = otp;
  agreement.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  await agreement.save();

  return success(res, 'OTP sent successfully (Simulated)', { otp, bypassed: false });
});

exports.verifyOtpAndSign = asyncHandler(async (req, res) => {
  const agreement = await Agreement.findById(req.params.id);
  if (!agreement) {
    return res.status(404).json({ success: false, message: 'Agreement not found' });
  }

  const { otp, customerSignature } = req.body;

  const bypassSetting = await Setting.findOne({ key: 'otp_bypass' });
  const isBypassed = bypassSetting ? bypassSetting.value === true : false;

  if (!isBypassed) {
    if (!otp) {
      return res.status(400).json({ success: false, message: 'OTP is required' });
    }
    if (agreement.otp !== otp) {
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }
    if (agreement.otpExpiresAt && agreement.otpExpiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP has expired' });
    }
  }

  agreement.customerSignature = customerSignature || 'Signed via OTP';
  // Also sign for owner automatically or owner signs separately.
  // For safety, let's sign for both if OTP verified, or let them sign individually.
  agreement.status = agreement.customerSignature && agreement.ownerSignature ? 'signed' : 'partially_signed';
  if (agreement.status === 'signed' || isBypassed) {
    agreement.status = 'signed';
    agreement.signedAt = new Date();
  }
  await agreement.save();

  return success(res, 'Agreement signed successfully via OTP verification', agreement);
});
