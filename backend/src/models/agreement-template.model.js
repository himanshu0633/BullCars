const mongoose = require('mongoose');

const agreementTemplateSchema = new mongoose.Schema(
  {
    templateName: { type: String, required: true },
    serviceType: { type: String, enum: ['self_drive', 'cab', 'ride_share', 'transport'], required: true, index: true },
    agreementContent: { type: String, required: true },
    dynamicVariables: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('AgreementTemplate', agreementTemplateSchema);
