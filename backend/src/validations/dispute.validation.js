const { body, param } = require('express-validator');

exports.create = [
  body('reason').isIn([
    'damage',
    'refund',
    'payment',
    'late_return',
    'behaviour',
    'fake_review',
    'vehicle_condition',
    'agreement_issue',
    'owner_start_missing',
    'customer_start_missing',
    'owner_end_missing',
    'customer_end_missing',
    'inspection_rejected',
    'false_damage',
    'fuel_mismatch',
    'km_mismatch',
    'condition_mismatch'
  ]),
  body('journeyId').optional().isMongoId(),
  body('bookingId').optional().isMongoId(),
  body('raisedAgainst').optional().isMongoId(),
  body('againstUser').optional().isMongoId()
];

exports.reply = [
  body('disputeId').optional().notEmpty(),
  param('id').optional().notEmpty(),
  body('statement').notEmpty()
];

exports.get = [param('id').notEmpty()];

exports.resolve = [
  body('disputeId').optional().notEmpty(),
  param('id').optional().notEmpty(),
  body('status').optional().isIn(['resolved', 'closed', 'rejected', 'admin_review'])
];
