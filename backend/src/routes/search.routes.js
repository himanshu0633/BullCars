const router = require('express').Router();
const businesses = require('../controllers/business.controller');
const partners = require('../controllers/partner.controller');
const vehicles = require('../controllers/vehicle.controller');

router.get('/vehicles', vehicles.search);
router.get('/drivers', (req, res, next) => {
  req.query.partnerType = { $in: ['driver_partner', 'vehicle_driver_partner'] };
  req.query.approvalStatus = 'approved';
  partners.list(req, res, next);
});
router.get('/partners', (req, res, next) => {
  req.query.approvalStatus = 'approved';
  partners.list(req, res, next);
});
router.get('/businesses', (req, res, next) => {
  req.query.approvalStatus = 'approved';
  businesses.list(req, res, next);
});

module.exports = router;
