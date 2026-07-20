const mongoose = require('mongoose');

const checklistSchema = new mongoose.Schema(
  {
    exterior: String,
    interior: String,
    tyres: String,
    engine: String,
    fuel: String,
    odometer: String,
    documents: String,
    accessories: String,
    cleanliness: String,
    damage: String,
    remarks: String
  },
  { _id: false }
);

const inspectionSchema = new mongoose.Schema(
  {
    inspectionId: { type: String, unique: true, index: true },
    journeyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    inspectionType: { type: String, enum: ['before_delivery', 'after_return'], required: true },
    checklist: { type: checklistSchema, default: {} },
    images: { type: [String], default: [] },
    videos: { type: [String], default: [] },
    remarks: String,
    notes: String,
    result: { type: String, enum: ['pass', 'fail', 'damage_found'], default: 'pass' },
    status: { type: String, enum: ['draft', 'submitted', 'accepted', 'rejected'], default: 'draft' },
    submittedAt: Date,
    acceptedAt: Date,
    rejectedAt: Date
  },
  { timestamps: true }
);

module.exports = mongoose.model('Inspection', inspectionSchema);
