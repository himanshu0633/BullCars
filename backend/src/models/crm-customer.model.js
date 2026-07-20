const mongoose = require('mongoose');

const crmCustomerSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tags: { type: [String], default: [] },
    notes: String,
    isFavourite: { type: Boolean, default: false },
    isBlacklisted: { type: Boolean, default: false },
    outstandingAmount: { type: Number, default: 0 },
    lastBookingDate: Date,
    nextFollowUpDate: Date,
    birthdayReminderDate: Date,
    anniversaryReminderDate: Date,
    reminderNotes: String,
    repeatCustomerOffer: String
  },
  { timestamps: true }
);

crmCustomerSchema.index({ ownerId: 1, customerId: 1 }, { unique: true });

module.exports = mongoose.model('CrmCustomer', crmCustomerSchema);
