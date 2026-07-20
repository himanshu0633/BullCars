const router = require('express').Router();
const { body } = require('express-validator');
const vehicles = require('../controllers/vehicle.controller');
const { auth, roles } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/error.middleware');

router.get('/search', vehicles.search);
router.post('/', auth, [
  body('ownerType').isIn(['personal_partner', 'business']),
  body('vehicleType').isIn(['car', 'bike', 'taxi', 'truck', 'tempo', 'bus', 'traveller']),
  body('brand').notEmpty(),
  body('model').notEmpty(),
  body('variant').notEmpty(),
  body('fuelType').isIn(['petrol', 'diesel', 'cng', 'electric', 'hybrid']),
  body('transmission').isIn(['manual', 'automatic']),
  body('registrationNumber').notEmpty(),
  body('rcImage').notEmpty(),
  body('images').isArray({ min: 1 }),
  body('hasInsurance').isBoolean(),
  body('insuranceValidTill').custom((value, { req }) => !req.body.hasInsurance || !!value),
  body('hasYellowNumberPlate').isBoolean(),
  body('hasPermit').custom((value, { req }) => !req.body.hasYellowNumberPlate || typeof value === 'boolean'),
  body('permitStates').custom((value, { req }) => !req.body.hasPermit || (Array.isArray(value) && value.length > 0)),
  body('permitValidTill').custom((value, { req }) => !req.body.hasPermit || !!value),
  body('registeredOwnerName').notEmpty(),
  body('ownerRelation').isIn(['self', 'other']),
  body('ownerContactEmail').custom((value, { req }) => req.body.ownerRelation !== 'other' || /.+@.+\..+/.test(String(value || ''))),
  body('ownerContactMobile').custom((value, { req }) => req.body.ownerRelation !== 'other' || !!value),
  body('serviceTypes').isArray({ min: 1 })
], validate, vehicles.create);
router.get('/', auth, roles('admin'), vehicles.list);
router.patch('/:id/approval/:status', auth, roles('admin'), vehicles.approve);
router.patch('/:id/dents', auth, vehicles.updateDents);

module.exports = router;
