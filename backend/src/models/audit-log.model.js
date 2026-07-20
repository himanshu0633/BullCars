const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true },
    targetType: { type: String, required: true }, // e.g. User, Vehicle, BookingMaster, Plan, Coupon
    targetId: { type: mongoose.Schema.Types.ObjectId },
    oldValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    reason: { type: String, required: true },
    ip: String,
    device: String,
    browser: String,
    platform: String
  },
  { timestamps: true }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
