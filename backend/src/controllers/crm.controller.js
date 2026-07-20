const CrmCustomer = require('../models/crm-customer.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

async function getEntry(ownerId, customerId) {
  return CrmCustomer.findOneAndUpdate({ ownerId, customerId }, { $setOnInsert: { ownerId, customerId } }, { new: true, upsert: true });
}

exports.addNote = asyncHandler(async (req, res) => {
  const entry = await getEntry(req.user.id, req.params.customerId);
  entry.notes = req.body.notes;
  entry.outstandingAmount = req.body.outstandingAmount ?? entry.outstandingAmount;
  await entry.save();
  return success(res, 'Customer note saved', entry);
});

exports.updateNote = exports.addNote;

exports.addTag = asyncHandler(async (req, res) => {
  const entry = await getEntry(req.user.id, req.params.customerId);
  if (!entry.tags.includes(req.body.tag)) entry.tags.push(req.body.tag);
  await entry.save();
  return success(res, 'Customer tag added', entry);
});

exports.removeTag = asyncHandler(async (req, res) => {
  const entry = await getEntry(req.user.id, req.params.customerId);
  entry.tags = entry.tags.filter((tag) => tag !== req.params.tag);
  await entry.save();
  return success(res, 'Customer tag removed', entry);
});

exports.markFavourite = asyncHandler(async (req, res) => {
  const entry = await getEntry(req.user.id, req.params.customerId);
  entry.isFavourite = req.params.action === 'mark';
  await entry.save();
  return success(res, 'Favourite status updated', entry);
});

exports.blacklist = asyncHandler(async (req, res) => {
  const entry = await getEntry(req.user.id, req.params.customerId);
  entry.isBlacklisted = req.params.action === 'add';
  await entry.save();
  return success(res, 'Blacklist status updated', entry);
});

exports.followUp = asyncHandler(async (req, res) => {
  const entry = await getEntry(req.user.id, req.params.customerId);
  entry.nextFollowUpDate = req.body.nextFollowUpDate;
  entry.reminderNotes = req.body.reminderNotes;
  await entry.save();
  return success(res, 'Follow-up reminder created', entry);
});

exports.list = asyncHandler(async (req, res) => success(res, 'CRM customer list fetched', await CrmCustomer.find({ ownerId: req.user.id }).populate('customerId').sort({ updatedAt: -1 })));
