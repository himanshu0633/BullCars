const router = require('express').Router();
const damages = require('../controllers/damage.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.post('/', auth, damages.create);
router.patch('/:id/cost', auth, damages.updateCost);
router.patch('/:id/proof', auth, damages.uploadProof);
router.post('/:id/customer/:action', auth, damages.customerDecision);
router.post('/:id/admin-review', auth, roles('admin'), damages.adminReview);
router.post('/:id/close', auth, damages.close);
router.get('/:id/report', auth, damages.report);

module.exports = router;
