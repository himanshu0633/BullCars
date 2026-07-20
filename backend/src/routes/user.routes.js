const router = require('express').Router();
const users = require('../controllers/user.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.get('/me', auth, users.me);
router.get('/', auth, roles('admin'), users.list);

router.patch('/profile', auth, users.updateProfile);
router.patch('/preferences', auth, users.updatePreferences);
router.post('/wishlist', auth, users.wishlistAction);
router.post('/favourites', auth, users.favouriteOwner);
router.post('/blocks', auth, users.blockOwner);
router.post('/emergency-contacts', auth, users.updateEmergencyContacts);
router.post('/document-update-request', auth, users.requestDocumentUpdate);
router.post('/purchase-plan', auth, users.purchasePlan);
router.get('/plans', auth, users.getPlans);

module.exports = router;
