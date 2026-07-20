const Rule = require('../models/rule.model');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

exports.create = asyncHandler(async (req, res) => success(res, 'Rule created', await Rule.create(req.body), 201));
exports.list = asyncHandler(async (req, res) => success(res, 'Rules fetched', await Rule.find(req.query).sort({ createdAt: -1 })));
exports.update = asyncHandler(async (req, res) => {
  const rule = await Rule.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!rule) return res.status(404).json({ success: false, message: 'Rule not found' });
  return success(res, 'Rule updated', rule);
});
exports.deactivate = asyncHandler(async (req, res) => {
  const rule = await Rule.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!rule) return res.status(404).json({ success: false, message: 'Rule not found' });
  return success(res, 'Rule deactivated', rule);
});
