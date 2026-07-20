const router = require('express').Router();
const { body } = require('express-validator');
const businesses = require('../controllers/business.controller');
const { auth, roles } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/error.middleware');

router.post('/', auth, [
  body('businessName').notEmpty(),
  body('ownerName').notEmpty(),
  body('mobile').notEmpty(),
  body('businessType').isIn(['self_drive', 'cab', 'ride_share', 'transport', 'car_sell'])
], validate, businesses.create);
router.post('/kyc', [
  body('email').optional().isEmail(),
  body('mobile').optional().notEmpty(),
  body('kycConsent').custom((value) => value === true || value === 'true'),
  body('kycIdType').isIn(['aadhaar', 'pan', 'voter_id', 'passport', 'driving_license']),
  body('kycIdNumber').notEmpty(),
  body('kycFrontImage').notEmpty(),
  body('kycBackImage').notEmpty()
], validate, businesses.submitKyc);
router.get('/mine', auth, businesses.mine);
router.get('/', auth, roles('admin'), businesses.list);
router.patch('/:id/approval/:status', auth, roles('admin'), businesses.approve);
router.patch('/:id/kyc/:status', auth, roles('admin'), businesses.reviewKyc);

module.exports = router;
