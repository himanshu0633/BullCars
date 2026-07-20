const { body, param } = require('express-validator');

const objectId = (field) => body(field).isMongoId().withMessage(`${field} must be a valid id`);
const optionalNumber = (field) => body(field).optional().isNumeric().withMessage(`${field} must be numeric`);

exports.requestStart = [
  objectId('bookingId'),
  optionalNumber('startOdometer'),
  optionalNumber('startFuelLevel'),
  body('verificationMode').optional().isIn(['customer_id', 'qr_scan', 'mobile_number', 'booking_qr'])
];

exports.confirmStart = [
  body('journeyId').optional().isMongoId(),
  param('id').optional().isMongoId()
];

exports.requestEnd = [
  body('journeyId').optional().isMongoId(),
  param('id').optional().isMongoId(),
  optionalNumber('endOdometer'),
  optionalNumber('endFuelLevel')
];

exports.location = [
  param('id').isMongoId(),
  body('latitude').isNumeric(),
  body('longitude').isNumeric(),
  body('speed').optional().isNumeric(),
  body('heading').optional().isNumeric(),
  body('distanceTravelled').optional().isNumeric(),
  body('source').optional().isIn(['vehicle_gps', 'customer_app_gps'])
];

exports.idParam = [param('id').isMongoId()];
