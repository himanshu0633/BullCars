const mongoose = require('mongoose');

const popupCampaignSchema = new mongoose.Schema(
  {
    image: String,
    title: { type: String, required: true },
    description: String,
    ctaButtonText: String,
    ctaLink: String,
    targetRoles: { type: [String], default: ['customer', 'partner', 'business_owner'] },
    targetModules: { type: [String], default: ['self_drive', 'ride_share', 'cab', 'transport'] },
    frequency: { type: String, enum: ['one_time', 'daily', 'weekly', 'login_only'], default: 'one_time' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('PopupCampaign', popupCampaignSchema);
