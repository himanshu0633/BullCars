const router = require('express').Router();
const adminController = require('../controllers/admin-dashboard.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.use(auth, roles('admin'));

router.get('/stats', adminController.getStats);
router.post('/verify-document', adminController.verifyDocument);
router.get('/recommendations', adminController.getRecommendations);
router.post('/recommendations/action', adminController.runRecommendationAction);
router.post('/override/booking', adminController.overrideBooking);
router.post('/override/wallet', adminController.overrideUserWallet);
router.post('/toggle-setting', adminController.toggleGlobalSetting);
router.get('/audit-logs', adminController.getAuditLogs);

// Plans management
router.get('/plans', adminController.listPlans);
router.post('/plans', adminController.createPlan);

// Coupons management
router.get('/coupons', adminController.listCoupons);
router.post('/coupons', adminController.createCoupon);

// Popups campaigns
router.get('/popups', adminController.listPopups);
router.post('/popups', adminController.createPopup);

module.exports = router;
