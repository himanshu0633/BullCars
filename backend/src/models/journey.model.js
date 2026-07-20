const mongoose = require('mongoose');

const journeyStatuses = [
  'not_started',
  'ready_to_start',
  'start_pending',
  'started',
  'running',
  'return_pending',
  'end_pending',
  'inspection_pending',
  'completed_waiting_inspection',
  'completed',
  'disputed',
  'closed'
];

const serviceTypes = ['self_drive', 'cab', 'ride_share', 'transport'];

const statusLogSchema = new mongoose.Schema(
  {
    from: String,
    to: { type: String, enum: journeyStatuses, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String,
    changedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const timedAssetSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    uploadedAt: { type: Date, default: Date.now },
    label: String
  },
  { _id: false }
);

const journeySchema = new mongoose.Schema(
  {
    journeyId: { type: String, unique: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true, index: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    serviceType: { type: String, enum: serviceTypes, required: true },
    startTime: Date,
    endTime: Date,
    startOdometer: Number,
    endOdometer: Number,
    startFuelLevel: Number,
    endFuelLevel: Number,
    pickupLocation: String,
    dropLocation: String,
    startImages: { type: [String], default: [] },
    endImages: { type: [String], default: [] },
    startVideos: { type: [String], default: [] },
    endVideos: { type: [String], default: [] },
    startImageProofs: { type: [timedAssetSchema], default: [] },
    endImageProofs: { type: [timedAssetSchema], default: [] },
    startVideoProofs: { type: [timedAssetSchema], default: [] },
    endVideoProofs: { type: [timedAssetSchema], default: [] },
    odometerImages: { type: [timedAssetSchema], default: [] },
    fuelImages: { type: [timedAssetSchema], default: [] },
    existingDamageImages: { type: [timedAssetSchema], default: [] },
    rcVerificationImages: { type: [timedAssetSchema], default: [] },
    accessoriesChecklist: { type: Object, default: {} },
    customerStartSignature: String,
    ownerStartSignature: String,
    customerEndSignature: String,
    ownerEndSignature: String,
    ownerStartConfirmed: { type: Boolean, default: false },
    customerStartConfirmed: { type: Boolean, default: false },
    ownerEndConfirmed: { type: Boolean, default: false },
    customerEndConfirmed: { type: Boolean, default: false },
    inspectionStatus: { type: String, enum: ['not_started', 'pending', 'submitted', 'accepted', 'rejected'], default: 'not_started' },
    inspectionSubmittedByOwner: { type: Boolean, default: false },
    inspectionAcceptedByCustomer: { type: Boolean, default: false },
    inspectionRejectedByCustomer: { type: Boolean, default: false },
    liveTrackingEnabled: { type: Boolean, default: false },
    trackingSource: { type: String, enum: ['vehicle_gps', 'customer_app_gps'], default: 'customer_app_gps' },
    otpVerified: { type: Boolean, default: false },
    notes: String,
    status: { type: String, enum: journeyStatuses, default: 'ready_to_start', index: true },
    statusLogs: { type: [statusLogSchema], default: [] },
    auditLogs: { type: [Object], default: [] }
  },
  { timestamps: true }
);

journeySchema.methods.setStatus = function setStatus(status, changedBy, note) {
  if (this.status !== status) {
    this.statusLogs.push({ from: this.status, to: status, changedBy, note });
    this.status = status;
  }
};

module.exports = mongoose.model('Journey', journeySchema);
module.exports.journeyStatuses = journeyStatuses;
