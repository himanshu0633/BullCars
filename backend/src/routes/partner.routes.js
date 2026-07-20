const router = require('express').Router();
const { body } = require('express-validator');
const partners = require('../controllers/partner.controller');
const { auth, roles } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/error.middleware');

router.post('/apply', auth, [body('partnerType').isIn(['vehicle_partner', 'driver_partner', 'vehicle_driver_partner'])], validate, partners.apply);
router.get('/', auth, roles('admin'), partners.list);
router.patch('/:id/approval', auth, roles('admin'), [body('approvalStatus').isIn(['approved', 'rejected'])], validate, partners.approve);

module.exports = router;
