const { body, param } = require('express-validator');

exports.create = [
  body('journeyId').isMongoId(),
  body('inspectionType').isIn(['before_delivery', 'after_return'])
];

exports.submit = [
  body('inspectionId').optional().isMongoId(),
  param('id').optional().isMongoId(),
  body('result').optional().isIn(['pass', 'fail', 'damage_found'])
];

exports.customerDecision = [
  body('inspectionId').optional().isMongoId(),
  param('id').optional().isMongoId()
];
