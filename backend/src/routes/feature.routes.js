const router = require('express').Router();
const features = require('../controllers/feature.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.get('/', auth, features.list);
router.post('/', auth, roles('admin'), features.create);
router.patch('/:id', auth, roles('admin'), features.update);
router.patch('/:id/deactivate', auth, roles('admin'), features.deactivate);
router.post('/unlock', auth, features.unlock);
router.post('/verify-aadhaar', auth, features.verifyAadhaar);

module.exports = router;
