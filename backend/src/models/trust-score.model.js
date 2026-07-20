const mongoose = require('mongoose');

const trustScoreSchema = new mongoose.Schema(
  {
    entityType: { type: String, enum: ['customer', 'owner', 'driver', 'vehicle'], required: true, index: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    score: { type: Number, min: 0, max: 100, default: 60 },
    grade: { type: String, enum: ['Excellent', 'Trusted', 'Average', 'Risky', 'High Risk'], default: 'Average' },
    factors: { type: Object, default: {} },
    history: { type: [Object], default: [] },
    lastCalculatedAt: Date
  },
  { timestamps: true }
);

trustScoreSchema.index({ entityType: 1, entityId: 1 }, { unique: true });

module.exports = mongoose.model('TrustScore', trustScoreSchema);
